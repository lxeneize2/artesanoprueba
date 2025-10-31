import { Routes } from '@angular/router';
import { HomeComponent } from './components/home/home.component';
import { RecipesComponent } from './components/recipes/recipes.component';
import { MaterialsComponent } from './components/materials/materials.component';
import { HistoryComponent } from './components/history/history.component';
import { ClientsComponent } from './components/clients/clients.component';
import { StoreComponent } from './components/store/store.component';

export const APP_ROUTES: Routes = [
  { path: '', component: HomeComponent, title: 'Inicio' },
  { path: 'recipes', component: RecipesComponent, title: 'Recetas' },
  { path: 'materials', component: MaterialsComponent, title: 'Materiales' },
  { path: 'history', component: HistoryComponent, title: 'Historial' },
  { path: 'clients', component: ClientsComponent, title: 'Clientes' },
  { path: 'store', component: StoreComponent, title: 'Tienda' },
  { path: '**', redirectTo: '' }
];