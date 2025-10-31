import { Component, ChangeDetectionStrategy, signal, computed, inject, WritableSignal, effect, ViewChild, ElementRef } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { MaterialService, Material } from '../../services/material.service';
import { RecipeService, Recipe, Ingredient } from '../../services/recipe.service';
import { startWith } from 'rxjs/operators';

@Component({
  selector: 'app-recipes',
  templateUrl: './recipes.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DecimalPipe, FormsModule],
})
export class RecipesComponent {
  private fb: FormBuilder = inject(FormBuilder);
  private materialService = inject(MaterialService);
  private recipeService = inject(RecipeService);
  private decimalPipe = inject(DecimalPipe);
  @ViewChild('gramsInput') gramsInput!: ElementRef<HTMLInputElement>;

  // --- State Signals ---
  recipes = this.recipeService.recipes;
  sortedRecipes = computed(() => {
    return [...this.recipes()].sort((a, b) => a.name.localeCompare(b.name));
  });
  editingRecipeId = signal<number | null>(null);
  currentTab = signal<'info' | 'details'>('info');
  isSaving = signal(false);
  animateSuccess = signal(false);

  // --- Material Search ---
  materials = this.materialService.materials;
  searchTerm = signal('');
  searchFocused = signal(false);
  selectedMaterial = signal<Material | null>(null);
  ingredientGrams = signal<number | null>(null);

  filteredMaterials = computed(() => {
    if (!this.searchFocused()) return [];
    const term = this.searchTerm().toLowerCase();
    if (!term) return this.materials();
    return this.materials().filter(m => m.name.toLowerCase().includes(term));
  });

  // --- Form ---
  recipeForm: FormGroup;
  totalCost = signal<number>(0);

  constructor() {
    this.recipeForm = this.fb.group({
      // Tab 1
      name: ['', Validators.required],
      price: [null, [Validators.required, Validators.min(0)]],
      ingredients: this.fb.array([], Validators.minLength(1)),
      // Tab 2
      description: [''],
      photoUrls: this.fb.array([]),
      steps: this.fb.array([]),
    });

    // Subscribe to ingredient changes to update total cost in real-time
    this.ingredients.valueChanges.pipe(
      startWith(this.ingredients.value)
    ).subscribe((ingredients: Ingredient[]) => {
      this.totalCost.set(this.recipeService.calculateIngredientsCost(ingredients));
    });
  }

  // --- Form Array Getters ---
  get ingredients(): FormArray {
    return this.recipeForm.get('ingredients') as FormArray;
  }
  get photoUrls(): FormArray {
    return this.recipeForm.get('photoUrls') as FormArray;
  }
  get steps(): FormArray {
    return this.recipeForm.get('steps') as FormArray;
  }
  
  // --- Tab 1 Methods ---
  onSearchTermChange(event: Event) {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  onSearchBlur() {
    // Use setTimeout to allow click event on dropdown to fire before blur hides it
    setTimeout(() => {
      this.searchFocused.set(false);
    }, 200);
  }

  selectMaterial(material: Material) {
    this.selectedMaterial.set(material);
    this.searchTerm.set(material.name);
    this.searchFocused.set(false);
    // Focus the grams input automatically
    setTimeout(() => this.gramsInput.nativeElement.focus(), 0);
  }

  addIngredient() {
    const material = this.selectedMaterial();
    const grams = this.ingredientGrams();
    if (!material || !grams || grams <= 0) return;

    const newIngredient = {
      materialId: material.id,
      name: material.name,
      grams: grams
    };

    const currentIngredients = this.ingredients.getRawValue();
    const sortedIngredients = [...currentIngredients, newIngredient].sort((a,b) => a.name.localeCompare(b.name));
    
    this.ingredients.clear();

    sortedIngredients.forEach(ing => {
      this.ingredients.push(this.fb.group({
        materialId: [ing.materialId, Validators.required],
        name: [ing.name, Validators.required],
        grams: [ing.grams, [Validators.required, Validators.min(1)]]
      }));
    });
    
    // Reset fields for next ingredient
    this.selectedMaterial.set(null);
    this.ingredientGrams.set(null);
    this.searchTerm.set('');
  }
  
  removeIngredient(index: number) {
    this.ingredients.removeAt(index);
  }

  // --- Tab 2 Methods ---
  addPhotoUrl() {
    this.photoUrls.push(this.fb.control(''));
  }
  removePhotoUrl(index: number) {
    this.photoUrls.removeAt(index);
  }
  addStep() {
    this.steps.push(this.fb.group({
      description: ['', Validators.required],
      hours: [null, [Validators.min(0)]],
      minutes: [null, [Validators.min(0)]]
    }));
  }
  removeStep(index: number) {
    this.steps.removeAt(index);
  }

  // --- Navigation and CRUD ---
  nextTab() {
    if (this.recipeForm.get('name')?.valid && this.recipeForm.get('price')?.valid && this.ingredients.length > 0) {
      this.currentTab.set('details');
    }
  }

  saveRecipe() {
     if (this.recipeForm.invalid || this.isSaving()) {
      return;
    }
    this.isSaving.set(true);

    setTimeout(() => {
        const formValue = this.recipeForm.getRawValue();
        const editingId = this.editingRecipeId();
        
        // Convert hours and minutes to total minutes for saving
        const processedSteps = formValue.steps.map((step: { description: string, hours: number, minutes: number }) => ({
          description: step.description,
          time: (step.hours || 0) * 60 + (step.minutes || 0)
        }));
        
        const recipeData = { ...formValue, steps: processedSteps };

        if(editingId !== null) {
            this.recipeService.updateRecipe({ ...recipeData, id: editingId });
        } else {
            this.recipeService.addRecipe(recipeData);
        }

        this.isSaving.set(false);
        this.animateSuccess.set(true);
        this.cancelEdit();

        setTimeout(() => this.animateSuccess.set(false), 300);
    }, 750);
  }
  
  startEdit(recipe: Recipe) {
    this.editingRecipeId.set(recipe.id);
    this.recipeForm.patchValue({
      name: recipe.name,
      price: recipe.price,
      description: recipe.description
    });
    
    this.ingredients.clear();
    recipe.ingredients.forEach(ing => this.ingredients.push(this.fb.group(ing)));
    
    this.photoUrls.clear();
    recipe.photoUrls.forEach(url => this.photoUrls.push(this.fb.control(url)));

    this.steps.clear();
    recipe.steps.forEach(step => {
      this.steps.push(this.fb.group({
        description: step.description,
        hours: Math.floor(step.time / 60),
        minutes: step.time % 60
      }))
    });

    this.currentTab.set('info');
  }
  
  deleteRecipe(id: number) {
    this.recipeService.deleteRecipe(id);
     if (this.editingRecipeId() === id) {
      this.cancelEdit();
    }
  }

  cancelEdit() {
    this.editingRecipeId.set(null);
    this.recipeForm.reset();
    this.ingredients.clear();
    this.photoUrls.clear();
    this.steps.clear();
    this.currentTab.set('info');
  }

  public calculateRecipeCost(recipe: Recipe): number {
    return this.recipeService.calculateIngredientsCost(recipe.ingredients);
  }

  formatPrice(value: number): string {
    if (value === null || value === undefined) return '';
    const formattedValue = this.decimalPipe.transform(value, '1.2-2');
    return formattedValue?.endsWith('.00') ? formattedValue.slice(0, -3) : formattedValue || '';
  }
}
