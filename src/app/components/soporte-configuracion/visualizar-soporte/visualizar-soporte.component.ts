import { Component, Inject, AfterViewInit, ViewChild, ElementRef } from '@angular/core';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';

@Component({
    selector: 'visualizar-soporte',
    templateUrl: './visualizar-soporte.component.html',
    styleUrls: ['./visualizar-soporte.component.scss'],
    standalone: false
})
export class VisualizarSoporteDocumento implements AfterViewInit {
  @ViewChild('pdfViewer') pdfViewer!: ElementRef;

  constructor(@Inject(MAT_DIALOG_DATA) public data: any) { }

  ngAfterViewInit(): void {
    (this.pdfViewer.nativeElement as HTMLObjectElement).data = this.data.pdfUrl;
  }
}
