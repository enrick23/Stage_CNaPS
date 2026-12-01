import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DictionnaireShellComponent } from '../DictionnaireDonnees/pages/shell/dictionnaire-shell.component';
import { ExportComponent } from '../DictionnaireDonnees/pages/export/export.component';

const routes: Routes = [
  {
    path: '',
    component: DictionnaireShellComponent,
    children: [
      { path: '', component: ExportComponent, pathMatch: 'full' },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ExportRoutingModule {}
