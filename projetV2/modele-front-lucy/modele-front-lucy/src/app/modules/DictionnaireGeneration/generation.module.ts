import { NgModule } from '@angular/core';
import { GenerationRoutingModule } from './generation-routing.module';
import { DictionnaireSharedModule } from '../DictionnaireDonnees/dictionnaire-shared.module';
import { DictionnaireShellComponent } from '../DictionnaireDonnees/pages/shell/dictionnaire-shell.component';
import { NouvelleApplicationComponent } from '../DictionnaireDonnees/pages/nouvelle-application/nouvelle-application.component';
import { ApplicationContextService } from '../DictionnaireDonnees/services/application-context.service';
import { CatalogueService } from '../DictionnaireDonnees/services/catalogue.service';
import { DictionnaireService } from '../DictionnaireDonnees/services/dictionnaire.service';

@NgModule({
  declarations: [],
  imports: [DictionnaireSharedModule, GenerationRoutingModule],
  providers: [ApplicationContextService, CatalogueService, DictionnaireService],
})
export class GenerationModule {}
