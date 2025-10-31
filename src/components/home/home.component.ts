import { Component, ChangeDetectionStrategy, signal, inject, computed, OnDestroy, effect } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { RecipeService, Recipe, RecipeStep } from '../../services/recipe.service';
import { HistoryService } from '../../services/history.service';
import { ClientService } from '../../services/client.service';
import { OrderService } from '../../services/order.service';
import { startWith } from 'rxjs/operators';
import { Order, OrderProduct, OrderProcessState, ProcessStatus, StepState } from './order.model';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DecimalPipe, FormsModule]
})
export class HomeComponent implements OnDestroy {
  private fb: FormBuilder = inject(FormBuilder);
  private recipeService = inject(RecipeService);
  private historyService = inject(HistoryService);
  private clientService = inject(ClientService);
  private orderService = inject(OrderService);
  private decimalPipe = inject(DecimalPipe);

  // --- State Signals ---
  isModalOpen = signal(false);
  currentTab = signal<'customer' | 'delivery'>('customer');
  orders = this.orderService.orders;
  editingOrder = signal<Order | null>(null);
  flippedOrders = signal<Set<number>>(new Set());
  expandedProcessSteps = signal<Map<number, Set<string>>>(new Map());
  completingOrders = signal<Set<number>>(new Set());

  // --- Process Management ---
  processStates = signal<Map<number, OrderProcessState>>(new Map());
  private timerAudio: HTMLAudioElement;

  // --- Product Search ---
  recipes = this.recipeService.recipes;
  searchTerm = signal('');
  searchFocused = signal(false);
  
  filteredRecipes = computed(() => {
    if (!this.searchFocused()) return [];
    const term = this.searchTerm().toLowerCase();
    if (!term) return this.recipes();
    return this.recipes().filter(r => r.name.toLowerCase().includes(term));
  });

  // --- Form ---
  orderForm: FormGroup;
  totalOrderPrice = signal(0);
  
  // --- Calendar State ---
  displayDate = signal(new Date());
  readonly dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  readonly monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

  calendarGrid = computed(() => {
    const date = this.displayDate();
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    const firstDayOfWeek = firstDayOfMonth.getDay();
    const totalDaysInMonth = lastDayOfMonth.getDate();
    const grid: { day: number, isCurrentMonth: boolean, dateString: string }[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      grid.push({ day: 0, isCurrentMonth: false, dateString: '' });
    }
    for (let day = 1; day <= totalDaysInMonth; day++) {
      const dayDate = new Date(year, month, day);
      grid.push({ day, isCurrentMonth: true, dateString: this.formatDate(dayDate) });
    }
    return grid;
  });

  // --- Time Picker State ---
  readonly availableHours = Array.from({ length: 16 }, (_, i) => i + 8); // 8 to 23
  selectedHours = signal<number[]>([]);

  constructor() {
    this.orderForm = this.fb.group({
      customerName: ['', Validators.required],
      customerPhone: [''],
      products: this.fb.array([], Validators.minLength(1)),
      deliveryDate: ['', Validators.required],
      deliveryTimeStart: ['', Validators.required],
      deliveryTimeEnd: [''],
      comments: [''],
    });

    this.products.valueChanges.pipe(startWith(this.products.value)).subscribe((products: OrderProduct[]) => {
      const total = products.reduce((sum, p) => sum + (p.price * p.quantity), 0);
      this.totalOrderPrice.set(total);
    });

    // Initialize the audio object with a local sound file
    const audioSrc = 'Assets/Alarma.mp3';
    this.timerAudio = new Audio(audioSrc);

    effect(() => {
      const reverted = this.historyService.revertedOrder();
      if (reverted) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { completionDate, ...orderData } = reverted; // remove completionDate property
        this.orderService.addRevertedOrder(orderData);
        this.historyService.clearRevertedOrder();
      }
    });
  }
  
  ngOnDestroy() {
    // Clear all active intervals to prevent memory leaks
    this.processStates().forEach(orderState => {
      orderState.forEach(productState => {
        productState.forEach(stepState => {
          if (stepState.timerId) {
            clearInterval(stepState.timerId);
          }
        });
      });
    });
  }

  lookupClientByPhone() {
    const phone = this.orderForm.get('customerPhone')?.value;
    if (!phone) return;

    const client = this.clientService.getClientByPhone(phone);
    if (client) {
      this.orderForm.patchValue({
        customerName: client.name,
        comments: client.mainComment
      });
    }
  }
  
  private playTimerSound() {
    this.timerAudio.currentTime = 0; // Rewind to start
    this.timerAudio.play().catch(error => console.error("Failed to play timer sound:", error));
  }

  get products(): FormArray { return this.orderForm.get('products') as FormArray; }
  openModal() { this.isModalOpen.set(true); }
  closeModal() { this.isModalOpen.set(false); this.orderForm.reset(); this.products.clear(); this.currentTab.set('customer'); this.selectedHours.set([]); this.editingOrder.set(null); }
  nextTab() { if (this.orderForm.get('customerName')?.valid && this.products.length > 0) { this.currentTab.set('delivery'); } }
  addProduct(recipe: Recipe) { this.searchTerm.set(''); this.searchFocused.set(false); const productGroup = this.fb.group({ recipeId: [recipe.id], name: [recipe.name], quantity: [1, [Validators.required, Validators.min(1)]], price: [recipe.price], cutOption: ['Sin asignar', Validators.required] }); this.products.push(productGroup); }
  removeProduct(index: number) { this.products.removeAt(index); }
  onSearchBlur() { setTimeout(() => this.searchFocused.set(false), 200); }
  previousMonth() { this.displayDate.update(d => { const newDate = new Date(d); newDate.setMonth(newDate.getMonth() - 1); return newDate; }); }
  nextMonth() { this.displayDate.update(d => { const newDate = new Date(d); newDate.setMonth(newDate.getMonth() + 1); return newDate; }); }
  selectDate(dateString: string) { this.orderForm.patchValue({ deliveryDate: dateString }); }
  private formatDate(date: Date): string { const year = date.getFullYear(); const month = (date.getMonth() + 1).toString().padStart(2, '0'); const day = date.getDate().toString().padStart(2, '0'); return `${year}-${month}-${day}`; }
  toggleHour(hour: number) { const currentSelection = this.selectedHours(); let newSelection: number[]; if (currentSelection.includes(hour)) { newSelection = currentSelection.filter(h => h !== hour); } else { newSelection = currentSelection.length < 2 ? [...currentSelection, hour] : [currentSelection[0], hour]; } newSelection.sort((a, b) => a - b); this.selectedHours.set(newSelection); this.updateFormHours(newSelection); }
  private updateFormHours(hours: number[]) { const startTime = hours.length > 0 ? `${hours[0].toString().padStart(2, '0')}:00` : ''; const endTime = hours.length > 1 ? `${hours[1].toString().padStart(2, '0')}:00` : ''; this.orderForm.patchValue({ deliveryTimeStart: startTime, deliveryTimeEnd: endTime }); }
  
  saveOrder() {
    if (this.orderForm.invalid) { return; }
    const formValue = this.orderForm.getRawValue();
    const orderData = { ...formValue, total: this.totalOrderPrice() };
    const editing = this.editingOrder();
    if (editing) {
        const updatedOrder: Order = { ...editing, ...orderData };
        this.orderService.updateOrder(updatedOrder);
    } else {
        this.orderService.addOrder(orderData);
    }
    this.closeModal();
  }

  startEditOrder(order: Order) { this.editingOrder.set(order); this.orderForm.patchValue(order); this.products.clear(); order.products.forEach(p => { const productGroup = this.fb.group({ recipeId: [p.recipeId], name: [p.name], quantity: [p.quantity, [Validators.required, Validators.min(1)]], price: [p.price], cutOption: [p.cutOption, Validators.required] }); this.products.push(productGroup); }); if (order.deliveryTimeStart) { const startHour = parseInt(order.deliveryTimeStart.split(':')[0], 10); const endHour = order.deliveryTimeEnd ? parseInt(order.deliveryTimeEnd.split(':')[0], 10) : null; const hours = [startHour]; if (endHour !== null) { hours.push(endHour); } this.selectedHours.set(hours.sort((a, b) => a - b)); } else { this.selectedHours.set([]); } this.currentTab.set('customer'); this.isModalOpen.set(true); }
  
  completeOrder(order: Order) {
    this.completingOrders.update(set => {
        const newSet = new Set(set);
        newSet.add(order.id);
        return newSet;
    });

    setTimeout(() => {
        this.historyService.addOrderToHistory(order);
        this.deleteOrder(order.id);
        this.completingOrders.update(set => {
            const newSet = new Set(set);
            newSet.delete(order.id);
            return newSet;
        });
    }, 500); // Match CSS animation duration
  }

  deleteOrder(orderId: number) {
    const orderState = this.processStates().get(orderId);
    if (orderState) {
      orderState.forEach(productState => {
        productState.forEach(stepState => {
          if (stepState.timerId) {
            clearInterval(stepState.timerId);
          }
        });
      });
      this.processStates.update((states: Map<number, OrderProcessState>) => {
        const newStates = new Map(states);
        newStates.delete(orderId);
        return newStates;
      });
    }
    
    this.orderService.deleteOrder(orderId);

    this.flippedOrders.update((currentSet: Set<number>) => { const newSet = new Set(currentSet); newSet.delete(orderId); return newSet; });
    this.expandedProcessSteps.update((currentMap: Map<number, Set<string>>) => { const newMap = new Map(currentMap); newMap.delete(orderId); return newMap; });
  }

  flipCard(orderId: number) { this.flippedOrders.update((currentSet: Set<number>) => { const newSet = new Set(currentSet); if (newSet.has(orderId)) { newSet.delete(orderId); } else { newSet.add(orderId); } return newSet; }); }
  isFlipped(orderId: number): boolean { return this.flippedOrders().has(orderId); }
  toggleProcessStep(orderId: number, uniqueProductId: string) {
    this.expandedProcessSteps.update((currentMap: Map<number, Set<string>>) => {
        const newMap = new Map(currentMap);
        const currentSet = newMap.get(orderId) || new Set<string>();
        const newSet = new Set(currentSet);
        if (newSet.has(uniqueProductId)) {
            newSet.delete(uniqueProductId);
        } else {
            newSet.add(uniqueProductId);
        }
        newMap.set(orderId, newSet);
        return newMap;
    });
}
  isProcessStepExpanded(orderId: number, uniqueProductId: string): boolean { return this.expandedProcessSteps().get(orderId)?.has(uniqueProductId) ?? false; }

  handleStepAction(orderId: number, uniqueProductId: string, stepIndex: number, timeInMinutes: number) {
    const currentState = this.getStepState(orderId, uniqueProductId, stepIndex);
    
    if (currentState.status === ProcessStatus.Pending) {
        const newState: StepState = { status: ProcessStatus.InProgress };
        if (timeInMinutes > 0) {
            newState.remainingTime = timeInMinutes * 60;
            newState.timerId = window.setInterval(() => this.updateTimer(orderId, uniqueProductId, stepIndex), 1000);
        } else {
            // If there's no time, complete it instantly
            newState.status = ProcessStatus.Completed;
            newState.completionTime = new Date();
        }
        this.updateStepState(orderId, uniqueProductId, stepIndex, newState);

    } else if (currentState.status === ProcessStatus.InProgress || currentState.status === ProcessStatus.AwaitingConfirmation) {
        if (currentState.timerId) {
            clearInterval(currentState.timerId);
        }
        
        const newState: Partial<StepState> = { status: ProcessStatus.Completed };
        // Only set completion time if it wasn't already set by the timer finishing.
        if (currentState.status === ProcessStatus.InProgress) {
            newState.completionTime = new Date();
        }

        this.updateStepState(orderId, uniqueProductId, stepIndex, newState);

        const product = this.expandProducts(this.orders().find(o => o.id === orderId)!).find(p => p.uniqueId === uniqueProductId);
        const recipe = this.getRecipeById(product!.recipeId);
        if (recipe && stepIndex === recipe.steps.length - 1) {
            setTimeout(() => {
                this.expandedProcessSteps.update((currentMap: Map<number, Set<string>>) => {
                    const newMap = new Map(currentMap);
                    const stepSet = newMap.get(orderId);
                    if (stepSet?.has(uniqueProductId)) {
                        const newSet = new Set(stepSet);
                        newSet.delete(uniqueProductId);
                        newMap.set(orderId, newSet);
                    }
                    return newMap;
                });
            }, 500);
        }
    }
  }

  toggleProductCompletion(orderId: number, uniqueProductId: string) {
    const product = this.expandProducts(this.orders().find(o => o.id === orderId)!).find(p => p.uniqueId === uniqueProductId);
    const recipe = this.getRecipeById(product!.recipeId);
    if (!recipe) return;

    const isCompleted = this.isProductCompleted(orderId, uniqueProductId, recipe.steps);

    if (isCompleted) {
      // Revert all steps to pending
      recipe.steps.forEach((_, stepIndex) => {
        const currentState = this.getStepState(orderId, uniqueProductId, stepIndex);
        if (currentState.timerId) {
          clearInterval(currentState.timerId);
        }
        this.updateStepState(orderId, uniqueProductId, stepIndex, {
          status: ProcessStatus.Pending,
          completionTime: undefined,
          timerId: undefined,
          remainingTime: undefined
        });
      });
    } else {
      // Complete all steps
      const completionTime = new Date();
      recipe.steps.forEach((_, stepIndex) => {
        const currentState = this.getStepState(orderId, uniqueProductId, stepIndex);
        if (currentState.timerId) {
          clearInterval(currentState.timerId);
        }
        this.updateStepState(orderId, uniqueProductId, stepIndex, { status: ProcessStatus.Completed, completionTime });
      });

      setTimeout(() => {
        this.expandedProcessSteps.update((currentMap: Map<number, Set<string>>) => {
          const newMap = new Map(currentMap);
          const stepSet = newMap.get(orderId);
          if (stepSet?.has(uniqueProductId)) {
            const newSet = new Set(stepSet);
            newSet.delete(uniqueProductId);
            newMap.set(orderId, newSet);
          }
          return newMap;
        });
      }, 500);
    }
  }

  private updateTimer(orderId: number, uniqueProductId: string, stepIndex: number) {
    const stepState = this.getStepState(orderId, uniqueProductId, stepIndex);
    if (!stepState || stepState.status !== ProcessStatus.InProgress || !stepState.remainingTime) return;

    const newRemainingTime = stepState.remainingTime - 1;
    if (newRemainingTime <= 0) {
        if (stepState.timerId) {
          clearInterval(stepState.timerId);
        }
        this.updateStepState(orderId, uniqueProductId, stepIndex, { 
            status: ProcessStatus.AwaitingConfirmation, 
            remainingTime: 0,
            completionTime: new Date(),
            timerId: undefined
        });
        this.playTimerSound();
    } else {
        this.updateStepState(orderId, uniqueProductId, stepIndex, { remainingTime: newRemainingTime });
    }
  }

  private getStepState(orderId: number, uniqueProductId: string, stepIndex: number): StepState {
    return this.processStates().get(orderId)?.get(uniqueProductId)?.get(stepIndex) ?? { status: ProcessStatus.Pending };
  }

  private updateStepState(orderId: number, uniqueProductId: string, stepIndex: number, newState: Partial<StepState>) {
    this.processStates.update((allStates: Map<number, OrderProcessState>) => {
      const newStates = new Map(allStates);

      const orderStateSource = newStates.get(orderId);
      const orderState: OrderProcessState = orderStateSource ? new Map(orderStateSource) : new Map();

      const productStateSource = orderState.get(uniqueProductId);
      const productState: Map<number, StepState> = productStateSource ? new Map(productStateSource) : new Map();

      const currentState = productState.get(stepIndex) || { status: ProcessStatus.Pending };

      productState.set(stepIndex, { ...currentState, ...newState });
      orderState.set(uniqueProductId, productState);
      newStates.set(orderId, orderState);

      return newStates;
    });
  }

  getStepStatus(orderId: number, uniqueProductId: string, stepIndex: number): ProcessStatus {
    return this.getStepState(orderId, uniqueProductId, stepIndex).status;
  }
  
  getRemainingTime(orderId: number, uniqueProductId: string, stepIndex: number): number | undefined {
    return this.getStepState(orderId, uniqueProductId, stepIndex).remainingTime;
  }
  
  getCompletionTime(orderId: number, uniqueProductId: string, stepIndex: number): Date | undefined {
    return this.getStepState(orderId, uniqueProductId, stepIndex).completionTime;
  }

  isStepActionable(orderId: number, uniqueProductId: string, stepIndex: number, recipeSteps: RecipeStep[]): boolean {
    const currentStatus = this.getStepStatus(orderId, uniqueProductId, stepIndex);
    if (currentStatus === ProcessStatus.Completed || currentStatus === ProcessStatus.AwaitingConfirmation) return true;
    if (currentStatus === ProcessStatus.InProgress) return true;
    if (stepIndex === 0) return true;
    
    const previousStepStatus = this.getStepStatus(orderId, uniqueProductId, stepIndex - 1);
    return previousStepStatus === ProcessStatus.Completed;
  }
  
  isProductCompleted(orderId: number, uniqueProductId: string, recipeSteps: RecipeStep[]): boolean {
    if (!recipeSteps || recipeSteps.length === 0) return true;
    return recipeSteps.every((_, index) => this.getStepStatus(orderId, uniqueProductId, index) === ProcessStatus.Completed);
  }

  isOrderCompleted(order: Order): boolean {
    if (!order.products.length) return false;
    return this.expandProducts(order).every(product => {
        const recipe = this.getRecipeById(product.recipeId);
        return recipe ? this.isProductCompleted(order.id, product.uniqueId, recipe.steps) : true;
    });
  }

  public formatDeliveryDate(dateString: string): string { const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']; const date = new Date(dateString + 'T00:00:00'); const dayName = dayNames[date.getDay()]; const day = date.getDate(); const month = date.getMonth() + 1; return `${dayName} ${day}/${month}`; }
  public getOrderCutStatus(order: Order): string { if (order.products.some(p => p.cutOption === 'Sin asignar')) { return ''; } const hasCut = order.products.some(p => p.cutOption === 'Cortado'); const hasUncut = order.products.some(p => p.cutOption === 'Sin cortar'); if (hasCut && hasUncut) return 'Pedido Mixto'; if (hasCut) return 'Pedido Cortado'; if (hasUncut) return 'Pedido Sin Cortar'; return ''; }
  public getRecipeById(recipeId: number): Recipe | undefined { return this.recipeService.recipes().find(r => r.id === recipeId); }
  public expandProducts(order: Order) { return order.products.flatMap(product => Array.from({ length: product.quantity }, (_, i) => ({ ...product, instance: i + 1, uniqueId: `${product.recipeId}-${order.id}-${i}` }))); }
  
  public formatStepTime(totalMinutes: number): string {
    if (totalMinutes === 0) return '00:00:00';
    const totalSeconds = totalMinutes * 60;
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.round(totalSeconds % 60);
    const pad = (num: number) => num.toString().padStart(2, '0');
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  
  public formatRemainingTime(totalSeconds: number): string {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.round(totalSeconds % 60);
    const pad = (num: number) => num.toString().padStart(2, '0');
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  
  public formatCompletionTime(completionTime: Date | undefined): string {
    if (!completionTime) return '';
    const pad = (num: number) => num.toString().padStart(2, '0');
    return `Completado a las ${pad(completionTime.getHours())}:${pad(completionTime.getMinutes())}`;
  }

  formatPrice(value: number): string {
    if (value === null || value === undefined) return '';
    const formattedValue = this.decimalPipe.transform(value, '1.2-2');
    return formattedValue?.endsWith('.00') ? formattedValue.slice(0, -3) : formattedValue || '';
  }
}
