import { describe, expect, it } from 'vitest';
import { findIpv6s, isValidIpv6 } from './ipv6';

const values = (text: string) => findIpv6s(text).map((m) => m.value);

describe('isValidIpv6', () => {
  it('accepte les formes complètes et compressées', () => {
    expect(isValidIpv6('2001:0db8:85a3:0000:0000:8a2e:0370:7334')).toBe(true);
    expect(isValidIpv6('2001:db8::8a2e:370:7334')).toBe(true);
    expect(isValidIpv6('fe80::1')).toBe(true);
    expect(isValidIpv6('FE80::ABCD:1')).toBe(true);
  });

  it('refuse les formes invalides', () => {
    expect(isValidIpv6('2001::db8::1')).toBe(false); // deux "::"
    expect(isValidIpv6('1:2:3:4:5:6:7')).toBe(false); // 7 groupes sans "::"
    expect(isValidIpv6('12345::1')).toBe(false); // groupe trop long
    expect(isValidIpv6('::1')).toBe(false); // trop peu de groupes (choix assumé)
  });
});

describe('findIpv6s', () => {
  it('détecte dans une phrase', () => {
    expect(values('IPv6 : 2001:db8::8a2e:370:7334, ok')).toEqual(['2001:db8::8a2e:370:7334']);
    expect(values('adresse fe80::1:')).toEqual(['fe80::1']);
  });

  it('renvoie les bonnes positions', () => {
    expect(findIpv6s('ip fe80::1')).toEqual([{ type: 'IP', value: 'fe80::1', start: 3, end: 10 }]);
  });

  it('ignore les heures, adresses MAC et le code', () => {
    expect(values('à 10:30:45')).toEqual([]);
    expect(values('MAC 00:1A:2B:3C:4D:5E')).toEqual([]);
    expect(values('std::vector et Foo::bar')).toEqual([]);
  });
});
