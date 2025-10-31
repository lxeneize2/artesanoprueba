import { Component, ChangeDetectionStrategy, inject, computed } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { OrderService } from '../../services/order.service';
import { RecipeService } from '../../services/recipe.service';

interface PlanningHeader {
  date: Date;
  dayInitial: string;
  dayNumber: number;
  isToday: boolean;
}

interface PlanningRow {
  productName: string;
  quantities: (number | null)[];
}

@Component({
  selector: 'app-planning',
  templateUrl: './planning.component.html',
  imports: [CommonModule, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlanningComponent {
  private orderService = inject(OrderService);
  private recipeService = inject(RecipeService);
  private decimalPipe = inject(DecimalPipe);
  private readonly dayInitials = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

  planningData = computed(() => {
    const orders = this.orderService.orders();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const next7Days: Date[] = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      return date;
    });

    const headers: PlanningHeader[] = next7Days.map(date => ({
      date,
      dayInitial: this.dayInitials[date.getDay()],
      dayNumber: date.getDate(),
      isToday: date.getTime() === today.getTime(),
    }));

    const productionMap = new Map<string, number[]>();

    const firstDayTime = next7Days[0].getTime();
    const lastDayTime = next7Days[6].getTime();

    for (const order of orders) {
      const deliveryDate = new Date(order.deliveryDate + 'T00:00:00');
      deliveryDate.setHours(0, 0, 0, 0);
      
      if (deliveryDate.getTime() >= firstDayTime && deliveryDate.getTime() <= lastDayTime) {
        const dayIndex = Math.round((deliveryDate.getTime() - firstDayTime) / (1000 * 60 * 60 * 24));
        
        if(dayIndex >= 0 && dayIndex < 7) {
          for (const product of order.products) {
            if (!productionMap.has(product.name)) {
              productionMap.set(product.name, Array(7).fill(0));
            }
            const quantities = productionMap.get(product.name)!;
            quantities[dayIndex] += product.quantity;
          }
        }
      }
    }

    const rows: PlanningRow[] = Array.from(productionMap.entries()).map(([productName, quantities]) => ({
      productName,
      quantities: quantities.map(q => q > 0 ? q : null)
    })).sort((a,b) => a.productName.localeCompare(b.productName));

    return { headers, rows };
  });

  summaryStats = computed(() => {
    const orders = this.orderService.orders();
    let totalCost = 0;
    let totalRevenue = 0;

    for (const order of orders) {
      totalRevenue += order.total;
      for (const product of order.products) {
        const recipe = this.recipeService.getRecipeById(product.recipeId);
        if (recipe) {
          const recipeCost = this.recipeService.calculateIngredientsCost(recipe.ingredients);
          totalCost += recipeCost * product.quantity;
        }
      }
    }
    
    return { totalCost, totalRevenue };
  });

  formatPrice(value: number): string {
    if (value === null || value === undefined) return '';
    const formattedValue = this.decimalPipe.transform(value, '1.2-2');
    return formattedValue?.endsWith('.00') ? formattedValue.slice(0, -3) : formattedValue || '';
  }
}
