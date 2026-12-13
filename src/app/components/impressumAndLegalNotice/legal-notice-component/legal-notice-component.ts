import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-legal-notice-component',
  imports: [],
  templateUrl: './legal-notice-component.html',
  styleUrl: './legal-notice-component.scss',
})
  export class LegalNoticeComponent {

    constructor(private readonly router: Router) {

    }

    goBackToLogin(): void {
    this.router.navigate(['/login'])
  }
    
  }
