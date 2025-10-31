import { Component, ChangeDetectionStrategy, signal, inject, computed } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { RecipeService, Recipe } from '../../services/recipe.service';
import { OrderService } from '../../services/order.service';
import { OrderProduct } from '../home/order.model';

interface CartItem {
  recipeId: number;
  name: string;
  price: number;
  quantity: number;
  photoUrl: string; // First photo for display
}

@Component({
  selector: 'app-store',
  templateUrl: './store.component.html',
  styleUrls: ['./store.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, DecimalPipe, FormsModule, ReactiveFormsModule]
})
export class StoreComponent {
  // Services
  private recipeService = inject(RecipeService);
  private orderService = inject(OrderService);
  // FIX: Explicitly type FormBuilder to fix type inference issues.
  private fb: FormBuilder = inject(FormBuilder);
  private decimalPipe = inject(DecimalPipe);

  // State
  recipes = this.recipeService.recipes;
  cart = signal<CartItem[]>([]);
  isCartOpen = signal(false);
  isCheckoutOpen = signal(false);
  orderPlaced = signal(false);

  // Product Modal State
  selectedRecipe = signal<Recipe | null>(null);
  modalQuantity = signal(1);
  
  // Carousel State
  cardImageIndexes = signal<Map<number, number>>(new Map());
  modalImageIndex = signal(0);
  
  // Checkout Form
  checkoutForm: FormGroup;

  constructor() {
    this.checkoutForm = this.fb.group({
      customerName: ['', Validators.required],
      customerPhone: ['', Validators.required],
      comments: [''],
      products: this.fb.array([])
    });
  }

  // Computed Values
  cartTotalItems = computed(() => this.cart().reduce((sum, item) => sum + item.quantity, 0));
  cartTotalPrice = computed(() => this.cart().reduce((sum, item) => sum + (item.price * item.quantity), 0));

  get checkoutProductsControls() {
    return (this.checkoutForm.get('products') as FormArray).controls;
  }

  // --- Carousel Methods ---
  getCardImageIndex(recipeId: number): number {
    return this.cardImageIndexes().get(recipeId) || 0;
  }
  
  nextModalImage(): void {
    const recipe = this.selectedRecipe();
    if (!recipe || !recipe.photoUrls || recipe.photoUrls.length <= 1) return;
    this.modalImageIndex.update(index => (index + 1) % recipe.photoUrls.length);
  }
  
  prevModalImage(): void {
    const recipe = this.selectedRecipe();
    if (!recipe || !recipe.photoUrls || recipe.photoUrls.length <= 1) return;
    this.modalImageIndex.update(index => (index - 1 + recipe.photoUrls.length) % recipe.photoUrls.length);
  }

  // --- Product Modal ---
  openRecipeModal(recipe: Recipe): void {
    this.selectedRecipe.set(recipe);
    this.modalQuantity.set(1);
    this.modalImageIndex.set(0);
  }

  closeRecipeModal(): void {
    this.selectedRecipe.set(null);
  }
  
  increaseModalQuantity(): void {
    this.modalQuantity.update(q => q + 1);
  }

  decreaseModalQuantity(): void {
    this.modalQuantity.update(q => Math.max(1, q - 1));
  }

  // --- Cart Methods ---
  addToCart(recipe: Recipe, quantity: number): void {
    if (quantity <= 0) return;

    this.cart.update(currentCart => {
      const existingItem = currentCart.find(item => item.recipeId === recipe.id);
      if (existingItem) {
        return currentCart.map(item => 
          item.recipeId === recipe.id ? { ...item, quantity: item.quantity + quantity } : item
        );
      } else {
        return [...currentCart, {
          recipeId: recipe.id,
          name: recipe.name,
          price: recipe.price,
          quantity: quantity,
          photoUrl: recipe.photoUrls[0] || `https://picsum.photos/seed/${recipe.id}/600/800`
        }];
      }
    });
    this.closeRecipeModal();
  }

  updateCartQuantity(recipeId: number, change: number): void {
    this.cart.update(currentCart => {
      const item = currentCart.find(i => i.recipeId === recipeId);
      if (!item) return currentCart;
      
      const newQuantity = item.quantity + change;
      if (newQuantity <= 0) {
        return currentCart.filter(i => i.recipeId !== recipeId);
      }
      return currentCart.map(i => i.recipeId === recipeId ? { ...i, quantity: newQuantity } : i);
    });
  }

  removeFromCart(recipeId: number): void {
    this.cart.update(currentCart => currentCart.filter(item => item.recipeId !== recipeId));
  }
  
  toggleCartPanel(): void {
    this.isCartOpen.update(open => !open);
  }

  // --- Checkout ---
  startCheckout(): void {
    if(this.cart().length === 0) return;
    this.isCartOpen.set(false);
    this.isCheckoutOpen.set(true);

    const productsFormArray = this.checkoutForm.get('products') as FormArray;
    productsFormArray.clear();
    this.cart().forEach(item => {
      productsFormArray.push(this.fb.group({
        recipeId: [item.recipeId],
        name: [item.name],
        quantity: [item.quantity],
        price: [item.price],
        cutOption: ['Sin cortar', Validators.required]
      }));
    });
  }

  closeCheckout(): void {
    this.isCheckoutOpen.set(false);
  }

  submitOrder(): void {
    if (this.checkoutForm.invalid) return;

    const formValue = this.checkoutForm.getRawValue();
    const productsForOrder: OrderProduct[] = formValue.products.map((p: any) => ({
      recipeId: p.recipeId,
      name: p.name,
      quantity: p.quantity,
      price: p.price,
      cutOption: p.cutOption
    }));

    const total = productsForOrder.reduce((sum, p) => sum + (p.price * p.quantity), 0);

    this.orderService.addOrder({
      customerName: formValue.customerName,
      customerPhone: formValue.customerPhone,
      products: productsForOrder,
      total: total,
      deliveryDate: '', // To be set by baker
      deliveryTimeStart: '',
      deliveryTimeEnd: '',
      comments: formValue.comments
    });
    
    // Reset state
    this.isCheckoutOpen.set(false);
    this.cart.set([]);
    this.checkoutForm.reset();
    this.orderPlaced.set(true);
  }
  
  closeConfirmationModal(): void {
    this.orderPlaced.set(false);
  }

  // --- Formatting ---
  formatPrice(value: number): string {
    if (value === null || value === undefined) return '';
    const formattedValue = this.decimalPipe.transform(value, '1.2-2');
    return formattedValue?.endsWith('.00') ? formattedValue.slice(0, -3) : formattedValue || '';
  }
}
