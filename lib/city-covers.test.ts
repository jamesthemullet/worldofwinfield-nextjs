import { resolveCityCovers } from './city-covers';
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

describe('resolveCityCovers', () => {
  it('returns the image path when a jpg file exists for the city', () => {
    mockFiles(['ibiza-town.jpg']);

    const result = resolveCityCovers(['Ibiza Town']);

    expect(result['Ibiza Town']).toBe('/images/cities/ibiza-town.jpg');
  });

  it('returns null when no image file exists for the city', () => {
    const result = resolveCityCovers(['Unknown City']);

    expect(result['Unknown City']).toBeNull();
  });

  it('resolves multiple cities and keys the result by name', () => {
    mockFiles(['paris.jpg']);

    const result = resolveCityCovers(['Paris', 'Unknown City']);

    expect(result['Paris']).toBe('/images/cities/paris.jpg');
    expect(result['Unknown City']).toBeNull();
  });
});
