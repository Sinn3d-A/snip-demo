import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SnipApiService, SnipLink } from './snip-api.service';

@Component({
  selector: 'app-root',
  imports: [FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  private readonly api = inject(SnipApiService);

  readonly urlInput = signal('');
  readonly submitting = signal(false);
  readonly error = signal('');
  readonly createdLink = signal<SnipLink | null>(null);
  readonly links = signal<SnipLink[]>([]);

  constructor() {
    this.loadLinks();
  }

  setUrl(value: string): void {
    this.urlInput.set(value);
  }

  create(): void {
    const url = this.urlInput().trim();
    this.error.set('');
    this.createdLink.set(null);

    if (!this.isHttpUrl(url)) {
      this.error.set('Enter a valid http(s) URL.');
      return;
    }

    this.submitting.set(true);
    this.api.createLink(url).subscribe({
      next: (link) => {
        this.createdLink.set(link);
        this.urlInput.set('');
        this.links.update((current) => [link, ...current]);
        this.submitting.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(this.errorMessage(err));
        this.submitting.set(false);
      }
    });
  }

  private loadLinks(): void {
    this.api.listLinks().subscribe({
      next: (items) => this.links.set(items),
      error: () => this.error.set('Could not load links. Is the backend running on :3000?')
    });
  }

  private isHttpUrl(value: string): boolean {
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }

  private errorMessage(err: HttpErrorResponse): string {
    if (err.error && typeof err.error.error === 'string') {
      return err.error.error;
    }

    return 'Request failed. Check backend availability and try again.';
  }
}
