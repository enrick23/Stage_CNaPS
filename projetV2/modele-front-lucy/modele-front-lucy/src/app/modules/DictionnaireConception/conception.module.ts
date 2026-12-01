import { NgModule } from '@angular/core';
import { ConceptionRoutingModule } from './conception-routing.module';
import { DictionnaireSharedModule } from '../DictionnaireDonnees/dictionnaire-shared.module';
import { DictionnaireShellComponent } from '../DictionnaireDonnees/pages/shell/dictionnaire-shell.component';
import { NouvelleApplicationComponent } from '../DictionnaireDonnees/pages/nouvelle-application/nouvelle-application.component';
import { RattacherComponent } from '../DictionnaireDonnees/pages/rattacher/rattacher.component';
import { ApplicationContextService } from '../DictionnaireDonnees/services/application-context.service';
import { CatalogueService } from '../DictionnaireDonnees/services/catalogue.service';
import { DictionnaireService } from '../DictionnaireDonnees/services/dictionnaire.service';

@NgModule({
  declarations: [RattacherComponent],
  imports: [DictionnaireSharedModule, ConceptionRoutingModule],
  providers: [ApplicationContextService, CatalogueService, DictionnaireService],
})
export class ConceptionModule {}
