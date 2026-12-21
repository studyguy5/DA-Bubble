import { Component, CUSTOM_ELEMENTS_SCHEMA, output } from '@angular/core';
import { DialogRef } from '@angular/cdk/dialog';
import 'emoji-picker-element';
import { Emoji } from '../../../../interfaces/interfaces';

@Component({
  selector: 'app-emoji-picker-component',
  imports: [],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './emoji-picker-component.html',
  styleUrl: './emoji-picker-component.scss',
})
export class EmojiPickerComponent {

  constructor(private dialogRef: DialogRef<EmojiPickerComponent>) {
  }
  
  
  
  selectEmoji(event: CustomEvent) {
    let emojiDiv = (event as CustomEvent).detail
    this.dialogRef.close(event.detail.emoji);
  }
}

