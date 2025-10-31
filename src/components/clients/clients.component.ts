import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ClientService, Client } from '../../services/client.service';

@Component({
  selector: 'app-clients',
  templateUrl: './clients.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, DecimalPipe]
})
export class ClientsComponent {
  private clientService = inject(ClientService);
  private decimalPipe = inject(DecimalPipe);

  searchTerm = signal('');
  selectedClient = signal<Client | null>(null);

  // Edit state
  isEditing = signal(false);
  editName = signal('');
  editPhone = signal('');
  editComment = signal('');

  filteredClients = computed(() => {
    const clients = this.clientService.clients();
    const term = this.searchTerm().toLowerCase();

    if (!term) {
      return clients;
    }

    return clients.filter(client =>
      client.name.toLowerCase().includes(term) ||
      client.phone.replace(/\s+/g, '').includes(term.replace(/\s+/g, ''))
    );
  });

  selectClient(client: Client): void {
    this.selectedClient.set(client);
    this.isEditing.set(false); // Reset edit mode on new client select
    this.editName.set(client.name);
    this.editPhone.set(client.phone);
    this.editComment.set(client.mainComment);
  }

  closeModal(): void {
    this.selectedClient.set(null);
    this.isEditing.set(false);
  }

  startEditing(): void {
    this.isEditing.set(true);
  }

  cancelEditing(): void {
    if (this.selectedClient()) {
        this.editName.set(this.selectedClient()!.name);
        this.editPhone.set(this.selectedClient()!.phone);
        this.editComment.set(this.selectedClient()!.mainComment);
    }
    this.isEditing.set(false);
  }

  saveClient(): void {
    const client = this.selectedClient();
    if (!client) return;
    
    const newName = this.editName();
    const newPhone = this.editPhone();
    const newComment = this.editComment();

    this.clientService.updateClient(client.phone, newName, newPhone, newComment);
    this.isEditing.set(false);
    
    this.selectedClient.update(c => c ? ({
        ...c,
        name: newName,
        phone: newPhone,
        mainComment: newComment
    }) : null);
  }

  deleteClient(): void {
    const client = this.selectedClient();
    if (!client || !confirm(`¿Estás seguro de que quieres eliminar a ${client.name} y todo su historial? Esta acción no se puede deshacer.`)) {
        return;
    }
    this.clientService.deleteClient(client.phone);
    this.closeModal();
  }

  formatDate(d: Date | string): string {
    const date = typeof d === 'string' ? new Date(d + 'T00:00:00') : d;
    return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()}`;
  }

  formatPrice(value: number): string {
    if (value === null || value === undefined) return '';
    const formattedValue = this.decimalPipe.transform(value, '1.2-2');
    return formattedValue?.endsWith('.00') ? formattedValue.slice(0, -3) : formattedValue || '';
  }
}
