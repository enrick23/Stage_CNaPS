import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SearchableSelectComponent } from './components/searchable-select/searchable-select.component';
import { FicheObjetComponent } from './components/fiche-objet/fiche-objet.component';
import { FormulaireObjetComponent } from './components/formulaire-objet/formulaire-objet.component';
import { AssistantIaComponent } from './components/assistant-ia/assistant-ia.component';
import { DictionnaireShellComponent } from './pages/shell/dictionnaire-shell.component';
import { NouvelleApplicationComponent } from './pages/nouvelle-application/nouvelle-application.component';
import { DocumenterComponent } from './pages/documenter/documenter.component';

@NgModule({
  declarations: [
    SearchableSelectComponent,
    FicheObjetComponent,
    FormulaireObjetComponent,
    AssistantIaComponent,
    DictionnaireShellComponent,
    NouvelleApplicationComponent,
    DocumenterComponent,
  ],
  imports: [CommonModule, FormsModule, RouterModule],
  exports: [
    CommonModule,
    FormsModule,
    RouterModule,
    SearchableSelectComponent,
    FicheObjetComponent,
    FormulaireObjetComponent,
    AssistantIaComponent,
    DictionnaireShellComponent,
    NouvelleApplicationComponent,
    DocumenterComponent,
  ],
})
export class DictionnaireSharedModule {}
