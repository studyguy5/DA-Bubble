import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { createClient } from '@supabase/supabase-js';
import { environment } from '../../../../environment/environment_prod';
import { ReactiveFormsModule } from '@angular/forms';
import { signal } from '@angular/core';
import { supabaseClient } from '../../../services/supabase.client';


@Component({
  selector: 'app-reset-password-with-email-component',
  imports: [ReactiveFormsModule],
  templateUrl: './reset-password-with-email-component.html',
  styleUrl: './reset-password-with-email-component.scss',
})
export class ResetPasswordWithEmailComponent {
disableButton = true
input:any
supabase = supabaseClient
userFeedback = signal(false)
  constructor() {

  }

  validateEmail() {
    this.input = document.getElementById('email') as HTMLInputElement;
    if (!this.input) return
    let value = this.input.value
    const regex = /^[^\s@]+@[^\s@]{3,}\.[^\s@]{2,}$/;
    return regex.test(value.trim()) && this.input.value.length > 5 ? this.disableButton = false : this.disableButton = true;
}


  resetPasswordGroup = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.minLength(8), Validators.email, Validators.pattern(/\.(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/i)]),
  })

  async catchEmailAndSendResetLink(email: { value: string }) {
    this.userFeedback.set(true)
    setTimeout(() => {
      this.userFeedback.set(false)
    }, 3000);
  }

}
