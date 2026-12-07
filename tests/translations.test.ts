import {describe, expect, it} from 'vitest';
import ru from '@/messages/ru.json';
import uz from '@/messages/uz.json';
import en from '@/messages/en.json';
import zh from '@/messages/zh.json';
import handoff from '@/figma-handoff/text-layers.json';

function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)]));
  }
  return typeof value;
}

describe('translation dictionaries', () => {
  it('have identical key and array structures', () => {
    const reference = shape(ru);
    expect(shape(uz)).toEqual(reference);
    expect(shape(en)).toEqual(reference);
    expect(shape(zh)).toEqual(reference);
  });

  it('do not contain empty visible strings', () => {
    for (const dictionary of [ru, uz, en, zh]) {
      expect(JSON.stringify(dictionary)).not.toContain('""');
    }
  });

  it('keeps the source copy for the hero, ledger and lead forms', () => {
    const layers = new Map(Object.values(handoff).flatMap(({layers}) =>
      layers.map(({id, text}) => [id, text] as const)
    ));
    const byId = (...ids: string[]) => ids.map((id) => layers.get(id));

    expect(ru.hero.titleLines.join('\n')).toBe(layers.get('78:82'));
    expect(ru.problem.rows.flatMap(({criterion, left, right}) => [criterion, left, right])).toEqual(byId(
      '78:155', '78:159', '78:163', '78:166', '78:170', '78:174', '78:177', '78:181',
      '78:185', '78:188', '78:192', '78:196', '78:199', '78:203', '78:207'
    ));
    expect([ru.calculation.company, ru.calculation.contactName, ru.calculation.phone, ru.calculation.email, ru.calculation.submit])
      .toEqual(byId('78:783', '78:786', '78:790', '78:793', 'I78:798;3:15'));
    expect([ru.discussModal.fullName, ru.discussModal.phone, ru.discussModal.submit, ru.common.dispatchPhone])
      .toEqual(byId('78:1725', '78:1730', 'I78:1743;3:15', '78:1746'));
    expect([ru.successModal.title, ru.successModal.description]).toEqual(byId('78:2604', '78:2605'));
  });
});
