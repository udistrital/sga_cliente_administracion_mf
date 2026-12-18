import { Component } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { fromEvent } from 'rxjs';
import { getCookie } from './utils/cookie';


@Component({
    selector: 'sga-administracion-mf',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.scss'],
    standalone: false
})  
export class AppComponent {
  title = 'administracion';

  whatLang$ = fromEvent(window, 'lang');
 
  ngOnInit(): void {
    this.validateLang();
  }
 
  constructor(
    private readonly translate: TranslateService
  ) {}
 
  validateLang() {
    let lang = getCookie('lang') ?? 'es';
    this.whatLang$.subscribe((x:any) => {
      lang = x['detail']['answer'];
      this.translate.setDefaultLang(lang)
    });
    this.translate.setDefaultLang(getCookie('lang') ?? 'es');
  }
}

