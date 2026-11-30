import { Component } from '@angular/core';
import ketubahData from '../data/ketubah.json';
import { VisualStageComponent } from '../components/visual-stage.component';

@Component({
  selector: 'app-root',
  imports: [VisualStageComponent],
  template: `
    <main style="max-width: 960px; margin: 2rem auto; padding: 0 1rem; font-family: system-ui, sans-serif;">
      <app-visual-stage title="Ketubah.cz">
        <p>Autorské ketubah smlouvy, zakázková tvorba a ukázky práce.</p>
      </app-visual-stage>

      <section style="margin-top: 2rem; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1.5rem;">
        @for (item of items; track item.id) {
          <article style="border: 1px solid #e0e0e0; border-radius: 8px; padding: 1rem;">
            <img [src]="item.image" [alt]="item.title" style="width: 100%; height: 220px; object-fit: cover; border-radius: 4px; background: #f3f3f3;" />
            <h3>{{ item.title }}</h3>
            <p>{{ item.description }}</p>
            <p><strong>Technika:</strong> {{ item.technique }}</p>
            <p><strong>Rozměr:</strong> {{ item.dimensions }}</p>
            <p><strong>Cena:</strong> {{ item.price }}</p>
          </article>
        }
      </section>
    </main>
  `,
})
export class App {
  items = ketubahData;
}
