import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DictionnaireShellComponent } from '../DictionnaireDonnees/pages/shell/dictionnaire-shell.component';
import { NouvelleApplicationComponent } from '../DictionnaireDonnees/pages/nouvelle-application/nouvelle-application.component';

const routes: Routes = [
  {
    path: '',
    component: DictionnaireShellComponent,
    children: [
      { path: '', component: NouvelleApplicationComponent, pathMatch: 'full', data: { mode: 'ia' } },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class GenerationRoutingModule {}
