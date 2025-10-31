import { Injectable, signal } from '@angular/core';
import { Order } from '../components/home/order.model';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private readonly ordersSignal = signal<Order[]>([]);
  public readonly orders = this.ordersSignal.asReadonly();

  constructor() {
    this.ordersSignal.set(this.sortOrders(this._createSampleOrders()));
  }

  private sortOrders(orders: Order[]): Order[] {
    return orders.sort((a, b) => {
      // Orders without a delivery date go to the end
      if (!a.deliveryDate && !b.deliveryDate) return 0;
      if (!a.deliveryDate) return 1; // a is greater, goes to end
      if (!b.deliveryDate) return -1; // b is greater, goes to end
      
      const dateA = new Date(`${a.deliveryDate}T${a.deliveryTimeStart || '00:00'}`).getTime();
      const dateB = new Date(`${b.deliveryDate}T${b.deliveryTimeStart || '00:00'}`).getTime();
      return dateA - dateB;
    });
  }

  addOrder(orderData: Omit<Order, 'id'>): void {
    const newOrder: Order = { id: Date.now(), ...orderData };
    this.ordersSignal.update(currentOrders => this.sortOrders([...currentOrders, newOrder]));
  }

  updateOrder(updatedOrder: Order): void {
    this.ordersSignal.update(currentOrders => 
      this.sortOrders(currentOrders.map(o => o.id === updatedOrder.id ? updatedOrder : o))
    );
  }

  deleteOrder(orderId: number): void {
    this.ordersSignal.update(currentOrders => currentOrders.filter(o => o.id !== orderId));
  }
  
  addRevertedOrder(order: Order): void {
    this.ordersSignal.update(currentOrders => this.sortOrders([...currentOrders, order]));
  }

  private _createSampleOrders(): Order[] {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const getFutureDate = (daysToAdd: number): string => {
        const futureDate = new Date(today);
        futureDate.setDate(today.getDate() + daysToAdd);
        const year = futureDate.getFullYear();
        const month = (futureDate.getMonth() + 1).toString().padStart(2, '0');
        const day = futureDate.getDate().toString().padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    return [
      { id: 1, customerName: 'Elena Rodriguez', customerPhone: '+54 9 11 1234-5678', products: [{ recipeId: 1, name: 'Pan de Campo Clásico', quantity: 2, price: 1800, cutOption: 'Cortado' }, { recipeId: 3, name: 'Medialunas de Mantequilla', quantity: 1, price: 4200, cutOption: 'Sin cortar' }], total: 7800, deliveryDate: getFutureDate(1), deliveryTimeStart: '10:00', deliveryTimeEnd: '11:00', comments: 'Dejar en portería si no estoy.' },
      { id: 2, customerName: 'Carlos Gomez', customerPhone: '+54 9 351 8765-4321', products: [{ recipeId: 2, name: 'Brownies de Chocolate y Nueces', quantity: 1, price: 4500, cutOption: 'Sin cortar' }], total: 4500, deliveryDate: getFutureDate(2), deliveryTimeStart: '16:00', deliveryTimeEnd: '', comments: '' },
      { id: 3, customerName: 'Sofía Martinez', customerPhone: '+54 9 221 1122-3344', products: [{ recipeId: 3, name: 'Medialunas de Mantequilla', quantity: 2, price: 4200, cutOption: 'Sin asignar' }, { recipeId: 1, name: 'Pan de Campo Clásico', quantity: 1, price: 1800, cutOption: 'Cortado' }], total: 10200, deliveryDate: getFutureDate(2), deliveryTimeStart: '09:00', deliveryTimeEnd: '10:00', comments: 'Por favor que las medialunas no estén muy tostadas.'},
      { id: 4, customerName: 'Julián Alvarez', customerPhone: '+54 9 11 9988-7766', products: [{ recipeId: 1, name: 'Pan de Campo Clásico', quantity: 3, price: 1800, cutOption: 'Cortado' }], total: 5400, deliveryDate: getFutureDate(3), deliveryTimeStart: '18:00', deliveryTimeEnd: '', comments: 'Tocar timbre depto 3B.' },
      { id: 5, customerName: 'Valentina Torres', customerPhone: '+54 9 261 5544-3322', products: [{ recipeId: 2, name: 'Brownies de Chocolate y Nueces', quantity: 1, price: 4500, cutOption: 'Sin cortar' }, { recipeId: 1, name: 'Pan de Campo Clásico', quantity: 1, price: 1800, cutOption: 'Cortado' }], total: 6300, deliveryDate: getFutureDate(4), deliveryTimeStart: '14:00', deliveryTimeEnd: '15:00', comments: '' },
      { id: 6, customerName: 'Pedido Lejano', customerPhone: '+54 9 261 1111-2222', products: [{ recipeId: 3, name: 'Medialunas de Mantequilla', quantity: 5, price: 4200, cutOption: 'Sin asignar' }], total: 21000, deliveryDate: getFutureDate(14), deliveryTimeStart: '10:00', deliveryTimeEnd: '11:00', comments: 'Este pedido no debe aparecer en la grilla' }
    ];
  }
}