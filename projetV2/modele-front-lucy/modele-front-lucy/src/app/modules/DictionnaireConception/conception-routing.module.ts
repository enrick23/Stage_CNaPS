import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DictionnaireShellComponent } from '../DictionnaireDonnees/pages/shell/dictionnaire-shell.component';
import { NouvelleApplicationComponent } from '../DictionnaireDonnees/pages/nouvelle-application/nouvelle-application.component';
import { RattacherComponent } from '../DictionnaireDonnees/pages/rattacher/rattacher.component';

const routes: Routes = [
  {
    path: '',
    component: DictionnaireShellComponent,
    children: [
      { path: '', component: NouvelleApplicationComponent, pathMatch: 'full', data: { mode: 'formulaire' } },
      { path: 'rattacher', component: RattacherComponent },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ConceptionRoutingModule {}
