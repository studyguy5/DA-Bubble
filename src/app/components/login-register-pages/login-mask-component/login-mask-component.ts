import { Component, OnDestroy, signal, WritableSignal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from "@angular/router";
import { createClient } from '@supabase/supabase-js';
import { environment } from '../../../../environment/environment_prod';
import { Router, ActivatedRoute } from '@angular/router';
import { supabaseClient } from '../../../services/supabase.client';
import { AuthChangeEvent, Session } from '@supabase/supabase-js';


@Component({
  selector: 'app-login-mask-component',
  imports: [ReactiveFormsModule],
  templateUrl: './login-mask-component.html',
  styleUrl: './login-mask-component.scss',
})
export class LoginMaskComponent implements OnDestroy {
  supabase = supabaseClient
  loginGroup = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.minLength(6), Validators.email, Validators.pattern(/\.(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/i)]),
    password: new FormControl('', [Validators.required, Validators.minLength(8), Validators.maxLength(20)]),
  });
private authListener;

  constructor(private readonly router: Router) {
    this.authListener = this.supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) this.router.navigate(['home']);
    }).data.subscription;
  }

  ngOnDestroy(): void {
    this.authListener?.unsubscribe();
  }

  resetFeedback() {
    this.wrongCredentials.set(false)
  }

  wrongCredentials: WritableSignal<boolean> = signal(false)
  async submitRegisterData() {
    if (this.loginGroup.controls.email.invalid || this.loginGroup.controls.password.invalid) {
      this.loginGroup.markAllAsTouched();
      return;
    }
    const email = this.loginGroup.getRawValue().email || '';
    const password = this.loginGroup.getRawValue().password || '';
    const { data, error } = await this.supabase.auth.signInWithPassword(
      { email: email, password: password });
    if (error) {
      this.wrongCredentials.set(true)
      return;}
  if(data) {
    await this.router.navigate(['home'])
  }
    const { data: session, error: sessionError } = await this.supabase.
  from('profiles')
  .update({ activity_status: true })
  .eq('email', email)
  .select('activity_status, email')
if (sessionError) {
  throw sessionError}
  }


preFillData() {
  this.loginGroup.get('email')?.setValue('example45@example.com');
  this.loginGroup.get('password')?.setValue('123456');
}

  

  async signInAsGuest() {
  const { data: session, error: sessionError } = await this.supabase.auth.getSession() // bereits anonyme session holen, ließt eine bereits vorhandene session aus dem localen storage aus
  if (sessionError) {
    throw sessionError
  }
  if (session.session === null) {
    const { data: { user }, error: userError } = await this.supabase.auth.signInAnonymously(); // als anonym einloggen und anonyme session erzeugen
    if (userError) { //fehler beim anonym einloggen
      throw userError}
    if (!user || !user.id) {
      throw new Error('Supabase hat keinen anonymen User erzeugt.'); // common fehler meldung an User
      }
    return;}
}


  async continueAsGuest() {
  try {
    await this.signInAsGuest()
    const { data: session, error: sessionError } = await this.supabase.auth.getSession()
    if (sessionError || !session) {
      throw sessionError
    }
    await this.router.navigate(['/home']);
  } catch (error) {
    console.error('Fehler beim Anmelden als Gast:', error);
  }
}

async signInWithGoogle() {
 const error = await this.supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: document.baseURI,
    }
  })
  if (error){
    console.error('Google-Login fehlgeschlagen:', error.error);
}
}

redirectToResetWindowViaEmail() {
  this.router.navigate(['reset-password-with-email']);
}
}


