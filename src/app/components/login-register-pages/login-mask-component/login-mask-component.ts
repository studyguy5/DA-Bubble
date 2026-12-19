import { Component, signal, WritableSignal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from "@angular/router";
import { createClient } from '@supabase/supabase-js';
import { environment } from '../../../../environment/environment_prod';
import { Router, ActivatedRoute } from '@angular/router';
import { supabaseClient } from '../../../services/supabase.client';

@Component({
  selector: 'app-login-mask-component',
  imports: [ReactiveFormsModule],
  templateUrl: './login-mask-component.html',
  styleUrl: './login-mask-component.scss',
})
export class LoginMaskComponent {
  supabase = supabaseClient
  // supabase = createClient(environment.supabaseUrl, environment.supabasePublishKey)
  loginGroup = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email, Validators.pattern(/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/)]),
    password: new FormControl('', [Validators.required, Validators.minLength(8)]),
  });
  // private router = Inject(Router)


  constructor(private readonly router: Router) {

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
    // console.log('ausgeloggte UserDaten', email, password);

    const { data, error } = await this.supabase.auth.signInWithPassword(
      {
        email: email,
        password: password,
      }

    );
    if (error) {
      // console.log('Fehler beim Einloggen:', error.message);
      this.wrongCredentials.set(true)
      return;
    
  }
  if(data) {
    console.log('successfully created account', data);
    await this.router.navigate(['home'])
  }
    const { data: session, error: sessionError } = await this.supabase.
  from('profiles')
  .update({ activity_status: true })
  .eq('email', email)
  .select('activity_status, email')
// console.log('getSession erfolgreich', session)
if (sessionError) {
  // console.log('getSession-Fehler:', sessionError);
  throw sessionError
}
  }

preFillData() {
  this.loginGroup.get('email')?.setValue('example45@example.com');
  this.loginGroup.get('password')?.setValue('123456');
}

  

  async signInAsGuest() {
  // debugger
  const { data: session, error: sessionError } = await this.supabase.auth.getSession() // bereits anonyme session holen, ließt eine bereits vorhandene session aus dem localen storage

  if (sessionError) {
    // console.log('getSession-Fehler:', sessionError);
    throw sessionError
  }
  if (session.session === null) {
    const { data: { user }, error: userError } = await this.supabase.auth.signInAnonymously(); // als anonym einloggen und anonyme session erzeugen
    // console.log('signInAnonymously erfolgreich', user)
    if (userError) { //fehler beim anonym einloggen
      // console.log('signInAnonymously-Fehler:', userError);
      throw userError
    }
    if (!user || !user.id) {
      throw new Error('Supabase hat keinen anonymen User erzeugt.'); // common fehler meldung an User
    }

    // console.log('Anonymer Benutzer erstellt:', user.id); // erfolgreich anonym einloggen
    return;
  }

}

  async continueAsGuest() {
  // debugger;
  try {
    this.signInAsGuest()
    const { data: session, error: sessionError } = await this.supabase.auth.getSession()
    if (sessionError || !session) {
      // console.log(sessionError);
      throw sessionError
    }
    await this.router.navigate(['/home']);
  } catch (error) {
    // console.log(error);
  }

}

async signInWithGoogle() {
 const error = await this.supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: 'http://localhost:4200/home',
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


