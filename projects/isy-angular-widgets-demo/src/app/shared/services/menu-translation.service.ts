import {inject, Injectable} from '@angular/core';
import {MenuItem} from 'primeng/api';
import {HauptnavigationItem, HauptnavigationLink} from '@isy-angular-widgets/hauptfenster/public-api';
import {firstValueFrom} from 'rxjs';
import {TranslateService} from '@ngx-translate/core';

/**
 * A service to translate menu labels and titles using the ngx-translation service.
 * Instead of label or title descriptions, the i18n key has to be provided in the label or title field of a menu item.
 * @example
 * const items = [
 *   {
 *      label: 'my-lib.menu.label',
 *      items: [
 *        {
 *          label: 'my-lib.menu.other-label',
 *          title: 'my-lib.menu.title'
 *        }
 *      ]
 *   }
 * ];
 *
 * const translatedItems = await service.translateMenuItems(items)
 */
@Injectable({
  providedIn: 'root'
})
export class MenuTranslationService {
  private readonly translate = inject(TranslateService);

  /**
   * Translates all `label` and `title` fields of  {@link MenuItem} and all submenu items.
   * @param items Menu items to translate
   * @returns translated {@link MenuItem}
   */
  async translateMenuItems(items: MenuItem[]): Promise<MenuItem[]> {
    const translatedItems = [];

    for (const untranslatedItem of items) {
      const translatedItem = {...untranslatedItem};

      translatedItem.label = (await firstValueFrom(this.translate.get(untranslatedItem.label as string))) as string;

      if (translatedItem.title) {
        translatedItem.title = (await firstValueFrom(this.translate.get(untranslatedItem.title as string))) as string;
      }

      if (translatedItem.items) {
        translatedItem.items = await this.translateMenuItems(translatedItem.items);
      }

      translatedItems.push(translatedItem);
    }

    return translatedItems;
  }

  /**
   * Translates the main navigation and its groups.
   * @param items Main navigation items to translate
   * @returns Translated navigation items
   */
  async translateHauptnavigationItems(items: HauptnavigationItem[]): Promise<HauptnavigationItem[]> {
    return Promise.all(
      items.map(async (item) => {
        const label = (await firstValueFrom(this.translate.get(item.label))) as string;
        const title = item.title ? ((await firstValueFrom(this.translate.get(item.title))) as string) : undefined;
        if (!item.items) {
          return {...item, label, title};
        }
        const groups = await Promise.all(
          item.items.map(async (group) => ({
            ...group,
            label: (await firstValueFrom(this.translate.get(group.label))) as string,
            items: await Promise.all(group.items.map(async (entry) => this.translateHauptnavigationLink(entry)))
          }))
        );
        return {...item, label, title, items: groups};
      })
    );
  }

  private async translateHauptnavigationLink(item: HauptnavigationLink): Promise<HauptnavigationLink> {
    const label = (await firstValueFrom(this.translate.get(item.label))) as string;
    const title = item.title ? ((await firstValueFrom(this.translate.get(item.title))) as string) : undefined;
    return {...item, label, title};
  }
}
