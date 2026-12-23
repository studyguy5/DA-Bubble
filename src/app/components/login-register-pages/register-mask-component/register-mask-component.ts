import { Component } from '@angular/core';
import { Inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from "@angular/router";
import { createClient } from '@supabase/supabase-js';
import { environment } from '../../../../../src/environment/environment_prod';
import { Router, ActivatedRoute } from '@angular/router';
import { supabaseClient } from '../../../services/supabase.client';

@Component({
  selector: 'app-register-mask-component',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register-mask-component.html',
  styleUrl: './register-mask-component.scss',
})
export class RegisterMaskComponent {

  supabase = supabaseClient

  registerGroup = new FormGroup({
    fullName: new FormControl('', [Validators.required, Validators.minLength(6)]),
    email: new FormControl('', [Validators.required, Validators.minLength(6), Validators.email, Validators.email, Validators.pattern(/\.(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/i)]),
    password: new FormControl('', [Validators.required, Validators.minLength(8)]),
    acceptTerms: new FormControl(false, [Validators.requiredTrue]),
  });


  constructor(private readonly router: Router) {

  }

  async submitRegisterData() {
    const fullName = this.registerGroup.getRawValue().fullName || '';
    const email = this.registerGroup.getRawValue().email || '';
    const password = this.registerGroup.getRawValue().password || '';
    const { data, error } = await this.supabase.auth.signUp(
      { email: email, password: password,});
    if (error || !data) {
      throw error}
    let user = data.user;
    if(!user) return
    const { error: profilError } = await this.supabase
      .from('profiles')
      .update(
          { username: fullName })
      .eq('uuid', user.id)
    if (profilError) {
      throw profilError}
    if (data) {
      await this.router.navigateByUrl('selectAvatar');}
  }


  goToLegalNotice() {
    this.router.navigate(['/legalnotice'], {
      queryParams: { returnUrl: this.router.url }
    });
  }
}


// Login Daten zum testen===========================================
// Name: Peter
// E-Mail: peter@example.com
// Password: testZwei

// Login Daten zum testen===========================================
// Name: Manu
// E-Mail: manu@example.com
// Password: testDrei
