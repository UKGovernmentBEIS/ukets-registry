import { Component, Input } from '@angular/core';
import { SendRegistryActivationCodeTaskDetails } from '@shared/task-and-regulator-notice-management/model';

@Component({
  selector: 'app-send-registry-activation-code-task-details',
  templateUrl: './send-registry-activation-code-task-details.component.html',
  styleUrls: ['./send-registry-activation-code-task-details.component.css'],
})
export class SendRegistryActivationCodeTaskDetailsComponent {
  @Input()
  taskDetails: SendRegistryActivationCodeTaskDetails;
}
