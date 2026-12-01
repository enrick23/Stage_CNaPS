import { NgModule } from '@angular/core';
import { ExportRoutingModule } from './export-routing.module';
import { DictionnaireSharedModule } from '../DictionnaireDonnees/dictionnaire-shared.module';
import { DictionnaireShellComponent } from '../DictionnaireDonnees/pages/shell/dictionnaire-shell.component';
import { ExportComponent } from '../DictionnaireDonnees/pages/export/export.component';
import { ApplicationContextService } from '../DictionnaireDonnees/services/application-context.service';
import { CatalogueService } from '../DictionnaireDonnees/services/catalogue.service';
import { DictionnaireService } from '../DictionnaireDonnees/services/dictionnaire.service';

@NgModule({
  declarations: [ExportComponent],
  imports: [DictionnaireSharedModule, ExportRoutingModule],
  providers: [ApplicationContextService, CatalogueService, DictionnaireService],
})
export class ExportModule {}
