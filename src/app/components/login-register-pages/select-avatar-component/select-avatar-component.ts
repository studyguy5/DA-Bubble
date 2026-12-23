import { Component, inject, Inject } from '@angular/core';
import { ActivatedRoute, UrlSegment } from '@angular/router';
import { Router } from '@angular/router';
import { createClient, User } from '@supabase/supabase-js';
import { environment } from '../../../../environment/environment_prod';
import { signal } from '@angular/core';
import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { supabaseClient } from '../../../services/supabase.client';


@Component({
  selector: 'app-select-avatar-component',
  imports: [],
  templateUrl: './select-avatar-component.html',
  styleUrl: './select-avatar-component.scss',
})
export class SelectAvatarComponent {
supabase = supabaseClient
path: string
userFeedback = signal(false)
userFeedbackEdit = signal(false)
private dialog: Dialog | null = inject(Dialog, { optional: true })
private dialogRef = inject(DialogRef, { optional: true })
private dialogData = inject(DIALOG_DATA, { optional: true })
ownData: any | null = null
  constructor( private route: ActivatedRoute, private router: Router) { 
    this.path = "./images/avatarDefault.svg";
     this.ownData = this.dialogData
  }


  selectAvatar(path: string) {  
    let bigelement: HTMLImageElement | null = document.querySelector('.choosenAvatarBox img');
    if (bigelement) {
      bigelement.src = path
      this.path = path
    }  
  }

  async pushAvatarChoiseToSupabase(){
    if(!this.path) return
    const { data: { user }, error: userError } = await this.supabase.auth.getUser()
    if(!user || userError) return
    const { data, error } = await this.supabase
    .from('profiles')
    .update({ avatar_url: this.path })
    .eq('uuid', user.id)
    if(error) {
      console.log('error', error)
      return}
    this.redirectToHome(user)
  }

  closeDialog() {
    if (this.dialogRef) {
      this.dialogRef.close()                // als Dialog aus dem Profil geöffnet
    } else {
      this.router.navigate(['/register'])   // als Seite in der Registrierung
    }
  }

  redirectToHome(user: User){
    if(user && this.router.url === '/login') {
      this.router.navigate(['home'])
      this.userFeedback.set(true)
      setTimeout(() => {
        this.userFeedback.set(false)
      }, 3000);
    }else if(user && this.router.url === '/home') {
      this.router.navigate(['home'])
      this.userFeedbackEdit.set(true)
      setTimeout(() => {
        this.userFeedbackEdit.set(false)
        this.dialog?.closeAll()
      }, 3000);
    }
  }
}
