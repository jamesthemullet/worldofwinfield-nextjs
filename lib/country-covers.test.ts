import { resolveCountryCovers } from './country-covers';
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

describe('resolveCountryCovers', () => {
  it('returns the image path when a jpg file exists for the country', () => {
    mockFiles(['north-macedonia.jpg']);

    const result = resolveCountryCovers(['North Macedonia']);

    expect(result['North Macedonia']).toBe('/images/countries/north-macedonia.jpg');
  });

  it('returns null when no image file exists for the country', () => {
    const result = resolveCountryCovers(['Unknown Country']);

    expect(result['Unknown Country']).toBeNull();
  });

  it('checks all supported extensions in order, returning the first match', () => {
    mockFiles(['france.webp']);

    const result = resolveCountryCovers(['France']);

    expect(result['France']).toBe('/images/countries/france.webp');
  });
});
