import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ListeApplicationsComponent } from '../DictionnaireDonnees/pages/liste-applications/liste-applications.component';
import { ApplicationShellComponent } from '../DictionnaireDonnees/pages/application-shell/application-shell.component';
import { ObjetsApplicationComponent } from '../DictionnaireDonnees/pages/objets-application/objets-application.component';
import { FicheObjetPageComponent } from '../DictionnaireDonnees/pages/fiche-objet-page/fiche-objet-page.component';
import { DictionnaireShellComponent } from '../DictionnaireDonnees/pages/shell/dictionnaire-shell.component';
import { RedirectionDocumenterComponent } from '../DictionnaireDonnees/pages/redirection-documenter/redirection-documenter.component';

const routes: Routes = [
  {
    path: '',
    component: DictionnaireShellComponent,
    children: [
      { path: '', component: ListeApplicationsComponent, pathMatch: 'full' },
      { path: 'documenter', component: RedirectionDocumenterComponent },
      {
        path: ':application',
        component: ApplicationShellComponent,
        children: [
          { path: '', redirectTo: 'objets', pathMatch: 'full' },
          { path: 'objets', component: ObjetsApplicationComponent },
          { path: 'objets/:schema/:objet', component: FicheObjetPageComponent },
        ],
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ConsultationRoutingModule {}
