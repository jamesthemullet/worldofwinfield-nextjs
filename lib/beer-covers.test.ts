import { resolveBeerCovers } from './beer-covers';
import { listStaticImages } from './static-images';

jest.mock('./static-images');

const mockedListStaticImages = jest.mocked(listStaticImages);
const mockFiles = (files: string[]) => mockedListStaticImages.mockReturnValue(files);

beforeEach(() => {
  mockFiles([]);
});

afterEach(() => {
  jest.resetAllMocks();
});

describe('resolveBeerCovers', () => {
  it('returns the image path when a jpg file exists for the brewery', () => {
    mockFiles(['moor-beer-company.jpg']);

    const result = resolveBeerCovers([{ beerName: 'Dark Star', brewery: 'Moor Beer Company' }]);

    expect(result['Dark Star']).toBe('/images/beers/moor-beer-company.jpg');
  });

  it('returns null when no image file exists for the brewery', () => {
    mockFiles([]);

    const result = resolveBeerCovers([{ beerName: 'Unknown Pint', brewery: 'Unknown Brewery' }]);

    expect(result['Unknown Pint']).toBeNull();
  });

  it('slugifies brewery names with spaces and punctuation when looking up files', () => {
    mockFiles(['brasserie-dupont.jpg']);

    const result = resolveBeerCovers([{ beerName: 'Saison Dupont', brewery: 'Brasserie Dupont' }]);

    expect(result['Saison Dupont']).toBe('/images/beers/brasserie-dupont.jpg');
  });

  it('prefers a beer-specific image over the brewery image when both exist', () => {
    mockFiles(['shine.jpg', 'moor-beer-company.jpg']);

    const result = resolveBeerCovers([{ beerName: 'Shine', brewery: 'Moor Beer Company' }]);

    expect(result.Shine).toBe('/images/beers/shine.jpg');
  });

  it('falls back to the brewery image when no beer-specific image exists', () => {
    mockFiles(['moor-beer-company.jpg']);

    const result = resolveBeerCovers([
      { beerName: 'Some Other Beer', brewery: 'Moor Beer Company' },
    ]);

    expect(result['Some Other Beer']).toBe('/images/beers/moor-beer-company.jpg');
  });
});
