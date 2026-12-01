import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

/**
 * Compatibilité de l'ancienne URL /dictionnaire/documenter?mode=ia|formulaire&application=X :
 * - avec application : /dictionnaire/generation?application=X&mode=ia
 * - mode=formulaire sans application : /dictionnaire/conception?mode=formulaire
 * - sinon : /dictionnaire/consultation
 */
@Component({
  selector: 'app-dictionnaire-redirection-documenter',
  template: '<p role="status">Redirection…</p>',
})
export class RedirectionDocumenterComponent implements OnInit {
  constructor(private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const application = (params.get('application') || '').trim();
    const cible = application
      ? ['/dictionnaire/generation']
      : params.get('mode') === 'formulaire'
      ? ['/dictionnaire/conception']
      : ['/dictionnaire/consultation'];
    const queryParams = application
      ? { application, mode: 'ia' }
      : params.get('mode') === 'formulaire'
      ? { mode: 'formulaire' }
      : undefined;
    this.router.navigate(cible, { replaceUrl: true, queryParams });
  }
}
