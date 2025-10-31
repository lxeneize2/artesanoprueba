import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { HistoryService, CompletedOrder } from '../../services/history.service';
import { RecipeService } from '../../services/recipe.service';
import { OrderProduct } from '../home/order.model';

interface WeeklyGroup {
  weekKey: string;
  label: string;
  orders: CompletedOrder[];
  totalRevenue: number;
}

interface MonthlyStats {
  monthKey: string;
  label: string;
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
  totalOrders: number;
  productCounts: { name: string; quantity: number }[];
}

@Component({
  selector: 'app-history',
  templateUrl: './history.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, DecimalPipe]
})
export class HistoryComponent {
  private historyService = inject(HistoryService);
  private recipeService = inject(RecipeService);
  private decimalPipe = inject(DecimalPipe);

  completedOrders = this.historyService.completedOrders;
  expandedWeeks = signal<Set<string>>(new Set());
  expandedMonths = signal<Set<string>>(new Set());

  // --- Weekly Data ---
  weeklyData = computed<WeeklyGroup[]>(() => {
    const orders = this.completedOrders();
    const groups: { [key: string]: CompletedOrder[] } = {};

    for (const order of orders) {
      const weekKey = this.getWeekKey(order.completionDate);
      if (!groups[weekKey]) {
        groups[weekKey] = [];
      }
      groups[weekKey].push(order);
    }

    return Object.keys(groups).map(weekKey => {
      const weeklyOrders = groups[weekKey];
      const totalRevenue = weeklyOrders.reduce((sum, order) => sum + order.total, 0);
      return {
        weekKey,
        label: this.formatWeekLabel(new Date(weekKey)),
        orders: weeklyOrders,
        totalRevenue: totalRevenue
      };
    }).sort((a, b) => b.weekKey.localeCompare(a.weekKey)); // Sort descending
  });

  // --- Monthly Data ---
  monthlyData = computed<MonthlyStats[]>(() => {
    const orders = this.completedOrders();
    const groups: { [key: string]: CompletedOrder[] } = {};

    for (const order of orders) {
      const monthKey = this.getMonthKey(order.completionDate);
      if (!groups[monthKey]) {
        groups[monthKey] = [];
      }
      groups[monthKey].push(order);
    }

    return Object.keys(groups).map(monthKey => {
      const monthOrders = groups[monthKey];
      const totalRevenue = monthOrders.reduce((sum, order) => sum + order.total, 0);
      const productCountsMap = new Map<string, number>();

      let totalCost = 0;
      for (const order of monthOrders) {
        for (const product of order.products) {
          // Aggregate product counts
          const currentCount = productCountsMap.get(product.name) || 0;
          productCountsMap.set(product.name, currentCount + product.quantity);

          // Calculate cost
          const recipe = this.recipeService.recipes().find(r => r.id === product.recipeId);
          if (recipe) {
            totalCost += this.recipeService.calculateIngredientsCost(recipe.ingredients) * product.quantity;
          }
        }
      }

      const productCounts = Array.from(productCountsMap.entries()).map(([name, quantity]) => ({ name, quantity }));
      
      return {
        monthKey,
        label: this.formatMonthLabel(new Date(monthKey)),
        totalOrders: monthOrders.length,
        totalRevenue,
        totalCost,
        totalProfit: totalRevenue - totalCost,
        productCounts,
      };
    }).sort((a, b) => b.monthKey.localeCompare(a.monthKey)); // Sort descending
  });

  // --- UI Methods ---
  toggleWeek(weekKey: string) {
    this.expandedWeeks.update(set => {
      const newSet = new Set(set);
      if (newSet.has(weekKey)) {
        newSet.delete(weekKey);
      } else {
        newSet.add(weekKey);
      }
      return newSet;
    });
  }

  toggleMonth(monthKey: string) {
    this.expandedMonths.update(set => {
      const newSet = new Set(set);
      if (newSet.has(monthKey)) {
        newSet.delete(monthKey);
      } else {
        newSet.add(monthKey);
      }
      return newSet;
    });
  }

  revertOrder(order: CompletedOrder): void {
    this.historyService.revertOrder(order);
  }

  // --- Date Helpers ---
  private getMonday(d: Date): Date {
    d = new Date(d);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
    const monday = new Date(d.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    return monday;
  }

  private getWeekKey(d: Date): string {
    return this.getMonday(d).toISOString().split('T')[0];
  }

  private getMonthKey(d: Date): string {
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-01`;
  }

  formatDate(d: Date | string): string {
    const date = typeof d === 'string' ? new Date(d + 'T00:00:00') : d;
    return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}`;
  }

  private formatWeekLabel(monday: Date): string {
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const monthNames = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

    const mondayDay = monday.getDate();
    const sundayDay = sunday.getDate();
    const mondayMonth = monthNames[monday.getMonth()];
    const sundayMonth = monthNames[sunday.getMonth()];

    if (mondayMonth === sundayMonth) {
      return `Lunes ${mondayDay} a Domingo ${sundayDay} de ${mondayMonth}`;
    } else {
      return `Lunes ${mondayDay} de ${mondayMonth} a Domingo ${sundayDay} de ${sundayMonth}`;
    }
  }

  private formatMonthLabel(d: Date): string {
    const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    return `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
  }

  formatPrice(value: number): string {
    if (value === null || value === undefined) return '';
    const formattedValue = this.decimalPipe.transform(value, '1.2-2');
    return formattedValue?.endsWith('.00') ? formattedValue.slice(0, -3) : formattedValue || '';
  }
}
