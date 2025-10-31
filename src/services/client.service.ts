import { Injectable, signal, inject, computed } from '@angular/core';
import { HistoryService, CompletedOrder } from './history.service';
import { OrderProduct } from '../components/home/order.model';

export interface Client {
  phone: string;
  name: string;
  mainComment: string;
  orders: CompletedOrder[];
  totalOrders: number;
  lifetimeStats: { name: string; quantity: number }[];
}

@Injectable({
  providedIn: 'root'
})
export class ClientService {
  private historyService = inject(HistoryService);

  clients = computed<Client[]>(() => {
    const ordersByPhone = new Map<string, CompletedOrder[]>();

    // Group orders by phone number
    for (const order of this.historyService.completedOrders()) {
      if (!order.customerPhone) continue; // Skip orders without phone
      
      const clientOrders = ordersByPhone.get(order.customerPhone) || [];
      clientOrders.push(order);
      ordersByPhone.set(order.customerPhone, clientOrders);
    }

    const clientList: Client[] = [];
    for (const [phone, orders] of ordersByPhone.entries()) {
      // Sort orders to find the first one
      orders.sort((a, b) => a.completionDate.getTime() - b.completionDate.getTime());
      
      const firstOrder = orders[0];
      const recipeCounts = new Map<string, number>();

      for (const order of orders) {
        for (const product of order.products) {
          const currentCount = recipeCounts.get(product.name) || 0;
          recipeCounts.set(product.name, currentCount + product.quantity);
        }
      }

      clientList.push({
        phone: phone,
        name: firstOrder.customerName,
        mainComment: firstOrder.comments || '',
        orders: orders.sort((a, b) => b.completionDate.getTime() - a.completionDate.getTime()), // Show recent orders first in profile
        totalOrders: orders.length,
        lifetimeStats: Array.from(recipeCounts.entries()).map(([name, quantity]) => ({ name, quantity })),
      });
    }

    return clientList.sort((a, b) => b.totalOrders - a.totalOrders);
  });

  getClientByPhone(phone: string): Client | undefined {
    return this.clients().find(c => c.phone === phone);
  }

  updateClient(currentPhone: string, newName: string, newPhone: string, newMainComment: string): void {
    this.historyService.updateClientDetailsInHistory(currentPhone, newName, newPhone, newMainComment);
  }

  deleteClient(phone: string): void {
    this.historyService.deleteClientHistory(phone);
  }
}
