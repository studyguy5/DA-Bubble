import { Component, Inject } from '@angular/core';
import { createClient } from '@supabase/supabase-js';
import { environment } from '../../../../../environment/environment_prod';
import { Dialog } from '@angular/cdk/dialog';
import { UserService } from '../../../../services/user-service/user-service';
import { ProfileInfos } from '../../../../interfaces/interfaces';
import { signal } from '@angular/core';
import { FormControl } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { DIALOG_DATA } from '@angular/cdk/dialog';
import { SelectAvatarComponent } from '../../../login-register-pages/select-avatar-component/select-avatar-component';


@Component({
  selector: 'app-own-profile-overview-component',
  imports: [ReactiveFormsModule],
  templateUrl: './own-profile-overview-component.html',
  styleUrl: './own-profile-overview-component.scss',
})
export class OwnProfileOverviewComponent {
  // supabase = createClient(environment.supabaseUrl, environment.supabasePublishKey)
  // readonly profileInfos = signal<ProfileInfos[]>([]);
  // collectedInfos: any
  readonly DEFAULT_MALE_AVATAR = '/images/male_Avatar1.svg';
  constructor(@Inject(Dialog) private dialog: Dialog, private userService: UserService, @Inject(DIALOG_DATA) public data: any) {
    this.OwnProfileInfos = data.ownInfos[0]
    // console.log('this.data in own profile', this.OwnProfileInfos)
    // this.getOwnProfileInfos()

  }
  OwnProfileInfos: any
  readonly status_online = '/icons/status_online.svg';
  readonly status_offline = '/icons/status_offline.svg';
  

  closeDialog() {
    this.dialog.closeAll()
  }
  
  fullName = new FormControl('')
  editMode = false
  showEditModeForUserName() {
    this.editMode = !this.editMode
    if(this.editMode){

      const username = this.data?.username ?? '';
      console.log('username', username)
      this.fullName.setValue(username === null || 'null' ? 'User' : username)
    }

  }
  cancelEdit(){
    this.editMode = false
  }

  openAvatarSelect() {
  this.dialog.open(SelectAvatarComponent, {
    width: '606px',
    maxWidth: '90vw',
    panelClass: 'avatarSelectDialog',
  });
}

}