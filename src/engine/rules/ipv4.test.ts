import { describe, expect, it } from 'vitest';
import { findIpv4s } from './ipv4';

const values = (text: string) => findIpv4s(text).map((m) => m.value);

describe('findIpv4s', () => {
  it('détecte des adresses IPv4', () => {
    expect(values('serveur 192.168.1.10 et 10.0.0.1.')).toEqual(['192.168.1.10', '10.0.0.1']);
    expect(values('(8.8.8.8)')).toEqual(['8.8.8.8']);
    expect(values('255.255.255.255')).toEqual(['255.255.255.255']);
  });

  it('renvoie les bonnes positions', () => {
    expect(findIpv4s('IP 1.2.3.4')).toEqual([{ type: 'IP', value: '1.2.3.4', start: 3, end: 10 }]);
  });

  it('ignore les octets invalides et les zéros en tête', () => {
    expect(values('256.1.1.1')).toEqual([]);
    expect(values('192.168.01.1')).toEqual([]);
  });

  it('ignore les numéros de version', () => {
    expect(values('version 1.2.3.4')).toEqual([]);
    expect(values('v1.2.3.4')).toEqual([]);
    expect(values('v. 10.0.1.2')).toEqual([]);
    expect(values('build 4.1.0.12')).toEqual([]);
    expect(values('1.2.3.4.5')).toEqual([]);
  });

  it('ignore les dates et montants', () => {
    expect(values('le 12.03.2024')).toEqual([]);
    expect(values('1.234.567,00 €')).toEqual([]);
  });
});
