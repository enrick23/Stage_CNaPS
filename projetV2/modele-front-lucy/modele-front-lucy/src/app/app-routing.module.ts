import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AppGuard } from './modules/general/guard/app.guard';

const routes: Routes = [
  {
    path: '',
    redirectTo: 'dictionnaire/consultation',
    pathMatch: 'full',
  },
  {
    path: 'dictionnaire/consultation',
    loadChildren: () =>
      import('./modules/DictionnaireConsultation/consultation.module').then(
        (m) => m.ConsultationModule
      ),
  },
  {
    path: 'dictionnaire/conception',
    loadChildren: () =>
      import('./modules/DictionnaireConception/conception.module').then(
        (m) => m.ConceptionModule
      ),
  },
  {
    path: 'dictionnaire/generation',
    loadChildren: () =>
      import('./modules/DictionnaireGeneration/generation.module').then(
        (m) => m.GenerationModule
      ),
  },
  {
    path: 'dictionnaire/export',
    loadChildren: () =>
      import('./modules/DictionnaireExport/export.module').then(
        (m) => m.ExportModule
      ),
  },
  {
    path: 'dictionnaire/nouvelle',
    redirectTo: 'dictionnaire/conception',
    pathMatch: 'full',
  },
  {
    path: 'dictionnaire/catalogue',
    redirectTo: 'dictionnaire/consultation',
    pathMatch: 'full',
  },
  {
    path: 'dictionnaire/catalogue/:application',
    redirectTo: 'dictionnaire/consultation/:application',
  },
  {
    path: 'dictionnaire/catalogue/:application/:schema/:objet',
    redirectTo: 'dictionnaire/consultation/:application/objets/:schema/:objet',
  },
  {
    path: 'dictionnaire',
    loadChildren: () =>
      import('./modules/DictionnaireConsultation/consultation.module').then(
        (m) => m.ConsultationModule
      ),
  },
  {
    path: '',
    loadChildren: () =>
      import('./modules/RevuServices/revu-services.module').then(
        (m) => m.RevuServicesModule
      ),
  },
  {
    path: '**',
    redirectTo: 'dictionnaire/consultation',
  },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule { }
