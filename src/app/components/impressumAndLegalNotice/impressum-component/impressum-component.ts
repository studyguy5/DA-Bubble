import { Component, Inject } from '@angular/core';
import { Router } from '@angular/router';


@Component({
  selector: 'app-impressum-component',
  imports: [],
  templateUrl: './impressum-component.html',
  styleUrl: './impressum-component.scss',
})
export class ImpressumComponent {

impressum = true


  constructor(private readonly router: Router){

  }

  goBackToLogin(): void {
    this.router.navigate(['/login'])
  }
}
