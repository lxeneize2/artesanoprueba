import { Component, ChangeDetectionStrategy, signal, inject, computed } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MaterialService, Material } from '../../services/material.service';
import { DecimalPipe } from '@angular/common';

@Component({
  selector: 'app-materials',
  templateUrl: './materials.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DecimalPipe]
})
export class MaterialsComponent {
  // FIX: Explicitly type FormBuilder to fix type inference issues.
  private fb: FormBuilder = inject(FormBuilder);
  private materialService = inject(MaterialService);
  private decimalPipe = inject(DecimalPipe);

  materials = this.materialService.materials;
  sortedMaterials = computed(() => {
    return [...this.materials()].sort((a, b) => a.name.localeCompare(b.name));
  });

  editingMaterialId = signal<number | null>(null);
  materialForm: FormGroup;
  isSaving = signal(false);
  animateSuccess = signal(false);

  constructor() {
    this.materialForm = this.fb.group({
      name: ['', Validators.required],
      price: [null, [Validators.required, Validators.min(1)]],
      grams: [null, [Validators.required, Validators.min(1)]],
    });
  }

  saveMaterial(): void {
    if (this.materialForm.invalid || this.isSaving()) {
      return;
    }

    this.isSaving.set(true);

    setTimeout(() => {
      const formValue = this.materialForm.value;
      const editingId = this.editingMaterialId();

      if (editingId !== null) {
        this.materialService.updateMaterial({ id: editingId, ...formValue });
      } else {
        this.materialService.addMaterial(formValue);
      }
      
      this.isSaving.set(false);
      this.animateSuccess.set(true);
      
      this.cancelEdit();

      setTimeout(() => {
        this.animateSuccess.set(false);
      }, 300); // Duration of the vibrate animation

    }, 750); // 0.75 seconds for the loading bar
  }

  startEdit(material: Material): void {
    this.editingMaterialId.set(material.id);
    this.materialForm.setValue({
      name: material.name,
      price: material.price,
      grams: material.grams
    });
  }

  deleteMaterial(id: number): void {
    this.materialService.deleteMaterial(id);
    if (this.editingMaterialId() === id) {
      this.cancelEdit();
    }
  }

  cancelEdit(): void {
    this.editingMaterialId.set(null);
    this.materialForm.reset();
  }

  formatNumber(value: number): string {
    if (value === null || value === undefined || !isFinite(value)) return 'N/A';
    const formattedValue = this.decimalPipe.transform(value, '1.2-2');
    if (!formattedValue) return 'N/A';
    return formattedValue.endsWith('.00') ? formattedValue.slice(0, -3) : formattedValue;
  }
}
