// --- Interfaces ---
export interface OrderProduct {
  recipeId: number;
  name: string;
  quantity: number;
  price: number;
  cutOption: 'Cortado' | 'Sin cortar' | 'Sin asignar';
}

export interface Order {
  id: number;
  customerName: string;
  customerPhone: string;
  products: OrderProduct[];
  total: number;
  deliveryDate: string;
  deliveryTimeStart: string;
  deliveryTimeEnd: string;
  comments: string;
}

// --- New Process State Management Types ---
export enum ProcessStatus {
  Pending = 'pending',
  InProgress = 'in_progress',
  AwaitingConfirmation = 'awaiting_confirmation',
  Completed = 'completed'
}

export interface StepState {
  status: ProcessStatus;
  timerId?: number;
  remainingTime?: number; // in seconds
  completionTime?: Date;
}

// Map<uniqueProductId, Map<stepIndex, StepState>>
export type OrderProcessState = Map<string, Map<number, StepState>>