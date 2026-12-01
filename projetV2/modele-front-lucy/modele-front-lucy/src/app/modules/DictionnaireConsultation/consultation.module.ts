import { NgModule } from '@angular/core';
import { ConsultationRoutingModule } from './consultation-routing.module';
import { DictionnaireSharedModule } from '../DictionnaireDonnees/dictionnaire-shared.module';
import { ListeApplicationsComponent } from '../DictionnaireDonnees/pages/liste-applications/liste-applications.component';
import { ApplicationShellComponent } from '../DictionnaireDonnees/pages/application-shell/application-shell.component';
import { ObjetsApplicationComponent } from '../DictionnaireDonnees/pages/objets-application/objets-application.component';
import { FicheObjetPageComponent } from '../DictionnaireDonnees/pages/fiche-objet-page/fiche-objet-page.component';
import { DictionnaireShellComponent } from '../DictionnaireDonnees/pages/shell/dictionnaire-shell.component';
import { RedirectionDocumenterComponent } from '../DictionnaireDonnees/pages/redirection-documenter/redirection-documenter.component';
import { ApplicationContextService } from '../DictionnaireDonnees/services/application-context.service';
import { CatalogueService } from '../DictionnaireDonnees/services/catalogue.service';
import { DictionnaireService } from '../DictionnaireDonnees/services/dictionnaire.service';

@NgModule({
  declarations: [
    ListeApplicationsComponent,
    ApplicationShellComponent,
    ObjetsApplicationComponent,
    FicheObjetPageComponent,
    RedirectionDocumenterComponent,
  ],
  imports: [DictionnaireSharedModule, ConsultationRoutingModule],
  providers: [ApplicationContextService, CatalogueService, DictionnaireService],
})
export class ConsultationModule {}
