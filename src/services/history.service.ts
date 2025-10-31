import { Injectable, signal } from '@angular/core';
import { Order } from '../components/home/order.model';

export interface CompletedOrder extends Order {
  completionDate: Date;
}

@Injectable({
  providedIn: 'root'
})
export class HistoryService {
  completedOrders = signal<CompletedOrder[]>([]);
  private revertedOrderSource = signal<CompletedOrder | null>(null);
  public revertedOrder = this.revertedOrderSource.asReadonly();

  constructor() {
    // Populate with rich sample data for September and October 2025
    this.completedOrders.set(this.createSampleHistory());
  }

  addOrderToHistory(order: Order): void {
    const completedOrder: CompletedOrder = {
      ...order,
      completionDate: new Date()
    };
    this.completedOrders.update(orders => [...orders, completedOrder].sort((a, b) => b.completionDate.getTime() - a.completionDate.getTime()));
  }

  revertOrder(orderToRevert: CompletedOrder): void {
    this.completedOrders.update(orders => orders.filter(o => o.id !== orderToRevert.id));
    this.revertedOrderSource.set(orderToRevert);
  }

  clearRevertedOrder(): void {
    this.revertedOrderSource.set(null);
  }

  updateClientDetailsInHistory(currentPhone: string, newName: string, newPhone: string, newMainComment: string): void {
    this.completedOrders.update(orders => {
      const clientOrders = orders.filter(o => o.customerPhone === currentPhone);
      if (!clientOrders.length) return orders;

      // Find the oldest order to update the main comment, as it's the source of truth for the client profile comment
      const oldestOrder = [...clientOrders].sort((a, b) => a.completionDate.getTime() - b.completionDate.getTime())[0];

      return orders.map(order => {
        if (order.customerPhone === currentPhone) {
          const updatedOrder = { 
            ...order, 
            customerName: newName,
            customerPhone: newPhone
          };
          if (order.id === oldestOrder.id) {
            updatedOrder.comments = newMainComment;
          }
          return updatedOrder;
        }
        return order;
      });
    });
  }

  deleteClientHistory(phone: string): void {
    this.completedOrders.update(orders => orders.filter(o => o.customerPhone !== phone));
  }

  private createSampleHistory(): CompletedOrder[] {
    const sampleHistory: CompletedOrder[] = [
      // --- October 2025 ---
      // Mariana Lopez (Recurring)
      { id: 101, customerName: 'Mariana López', customerPhone: '+54 9 11 1111-2222', products: [{ recipeId: 1, name: 'Pan de Campo Clásico', quantity: 2, price: 1800, cutOption: 'Cortado' }], total: 3600, deliveryDate: '2025-10-28', deliveryTimeStart: '15:00', deliveryTimeEnd: '', comments: 'Gracias!', completionDate: new Date('2025-10-28T15:00:00') },
      
      // Jorge Fernandez (Recurring)
      { id: 102, customerName: 'Jorge Fernandez', customerPhone: '+54 9 351 3333-4444', products: [{ recipeId: 3, name: 'Medialunas de Mantequilla', quantity: 2, price: 4200, cutOption: 'Sin asignar' }], total: 8400, deliveryDate: '2025-10-25', deliveryTimeStart: '10:00', deliveryTimeEnd: '11:00', comments: '', completionDate: new Date('2025-10-25T10:30:00') },
      
      // Lucia Benitez (Recurring)
      { id: 103, customerName: 'Lucía Benitez', customerPhone: '+54 9 221 5555-6666', products: [{ recipeId: 2, name: 'Brownies de Chocolate y Nueces', quantity: 1, price: 4500, cutOption: 'Sin cortar' }, { recipeId: 1, name: 'Pan de Campo Clásico', quantity: 1, price: 1800, cutOption: 'Cortado' }], total: 6300, deliveryDate: '2025-10-22', deliveryTimeStart: '18:00', deliveryTimeEnd: '', comments: 'Alergia a las almendras.', completionDate: new Date('2025-10-22T18:00:00') },
      
      // One-off clients
      { id: 104, customerName: 'Ricardo Molina', customerPhone: '+54 9 11 7777-8888', products: [{ recipeId: 1, name: 'Pan de Campo Clásico', quantity: 5, price: 1800, cutOption: 'Sin cortar' }], total: 9000, deliveryDate: '2025-10-18', deliveryTimeStart: '11:00', deliveryTimeEnd: '12:00', comments: '', completionDate: new Date('2025-10-18T11:45:00') },
      { id: 105, customerName: 'Camila Sosa', customerPhone: '+54 9 261 9999-0000', products: [{ recipeId: 3, name: 'Medialunas de Mantequilla', quantity: 3, price: 4200, cutOption: 'Sin asignar' }], total: 12600, deliveryDate: '2025-10-15', deliveryTimeStart: '09:00', deliveryTimeEnd: '', comments: 'Muy dulces por favor!', completionDate: new Date('2025-10-15T09:00:00') },
      
      // Lucia Benitez (Recurring) - Second order
      { id: 106, customerName: 'Lucía Benitez', customerPhone: '+54 9 221 5555-6666', products: [{ recipeId: 2, name: 'Brownies de Chocolate y Nueces', quantity: 2, price: 4500, cutOption: 'Sin cortar' }], total: 9000, deliveryDate: '2025-10-10', deliveryTimeStart: '16:00', deliveryTimeEnd: '17:00', comments: '', completionDate: new Date('2025-10-10T16:10:00') },
      
      // One-off client
      { id: 107, customerName: 'Valeria Rossi', customerPhone: '+54 9 341 5656-7878', products: [{ recipeId: 1, name: 'Pan de Campo Clásico', quantity: 1, price: 1800, cutOption: 'Cortado' }, { recipeId: 3, name: 'Medialunas de Mantequilla', quantity: 1, price: 4200, cutOption: 'Sin asignar' }], total: 6000, deliveryDate: '2025-10-04', deliveryTimeStart: '12:00', deliveryTimeEnd: '', comments: '', completionDate: new Date('2025-10-04T12:00:00') },
      
      // Jorge Fernandez (Recurring) - Second Order
      { id: 108, customerName: 'Jorge Fernandez', customerPhone: '+54 9 351 3333-4444', products: [{ recipeId: 1, name: 'Pan de Campo Clásico', quantity: 1, price: 1800, cutOption: 'Cortado' }], total: 1800, deliveryDate: '2025-10-01', deliveryTimeStart: '13:00', deliveryTimeEnd: '', comments: 'Pan bien dorado', completionDate: new Date('2025-10-01T13:00:00') },

      // --- September 2025 ---
      // Mariana Lopez (Recurring) - Second Order
      { id: 201, customerName: 'Mariana López', customerPhone: '+54 9 11 1111-2222', products: [{ recipeId: 1, name: 'Pan de Campo Clásico', quantity: 3, price: 1800, cutOption: 'Cortado' }], total: 5400, deliveryDate: '2025-09-29', deliveryTimeStart: '17:00', deliveryTimeEnd: '', comments: '', completionDate: new Date('2025-09-29T17:00:00') },
      
      // One-off client
      { id: 202, customerName: 'Matias Gonzalez', customerPhone: '+54 9 351 1010-2929', products: [{ recipeId: 2, name: 'Brownies de Chocolate y Nueces', quantity: 1, price: 4500, cutOption: 'Sin cortar' }], total: 4500, deliveryDate: '2025-09-24', deliveryTimeStart: '14:00', deliveryTimeEnd: '15:00', comments: 'Dejar en recepción.', completionDate: new Date('2025-09-24T14:30:00') },
      
      // One-off client
      { id: 203, customerName: 'Ramiro Castro', customerPhone: '+54 9 221 3838-4747', products: [{ recipeId: 3, name: 'Medialunas de Mantequilla', quantity: 4, price: 4200, cutOption: 'Sin asignar' }], total: 16800, deliveryDate: '2025-09-15', deliveryTimeStart: '08:00', deliveryTimeEnd: '09:00', comments: '', completionDate: new Date('2025-09-15T08:50:00') },
      
      // One-off client
      { id: 204, customerName: 'Carolina Núñez', customerPhone: '+54 9 11 5656-7878', products: [{ recipeId: 1, name: 'Pan de Campo Clásico', quantity: 1, price: 1800, cutOption: 'Sin cortar' }, { recipeId: 3, name: 'Medialunas de Mantequilla', quantity: 1, price: 4200, cutOption: 'Sin asignar' }, { recipeId: 2, name: 'Brownies de Chocolate y Nueces', quantity: 1, price: 4500, cutOption: 'Sin cortar' }], total: 10500, deliveryDate: '2025-09-08', deliveryTimeStart: '19:00', deliveryTimeEnd: '', comments: 'Pedido grande!', completionDate: new Date('2025-09-08T19:00:00') },
      
      // Mariana Lopez (Recurring) - Third Order
      { id: 205, customerName: 'Mariana López', customerPhone: '+54 9 11 1111-2222', products: [{ recipeId: 3, name: 'Medialunas de Mantequilla', quantity: 1, price: 4200, cutOption: 'Sin asignar' }], total: 4200, deliveryDate: '2025-09-12', deliveryTimeStart: '11:00', deliveryTimeEnd: '', comments: '', completionDate: new Date('2025-09-12T11:00:00') }
    ];
    
    // Sort by most recent completion date
    return sampleHistory.sort((a, b) => b.completionDate.getTime() - a.completionDate.getTime());
  }
}