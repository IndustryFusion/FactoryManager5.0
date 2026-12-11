import { toImageList } from './image-list';

describe('toImageList', () => {
  it('turns a single URL into a one-entry list', () => {
    expect(toImageList('a.png')).toEqual(['a.png']);
  });

  it('turns the "NULL" and empty placeholders into an empty list', () => {
    expect(toImageList('NULL')).toEqual([]);
    expect(toImageList('')).toEqual([]);
    expect(toImageList(['NULL', '', 'a.png'])).toEqual(['a.png']);
  });

  it('keeps a clean list as it is', () => {
    expect(toImageList(['a.png', 'b.png'])).toEqual(['a.png', 'b.png']);
  });

  it('flattens a list inside a list by one level', () => {
    expect(toImageList([['a.png', 'b.png']])).toEqual(['a.png', 'b.png']);
    expect(toImageList([['a.png'], 'b.png'])).toEqual(['a.png', 'b.png']);
  });

  it('drops anything that is not a URL string', () => {
    expect(toImageList([[['deep.png']], 3, null, 'a.png'])).toEqual(['a.png']);
    expect(toImageList(undefined)).toEqual([]);
    expect(toImageList({ url: 'a.png' })).toEqual([]);
  });
});
