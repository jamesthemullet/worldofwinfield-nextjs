import { resolveCheeseCovers } from './cheese-covers';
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

describe('resolveCheeseCovers', () => {
  it('returns the image path when a jpg file exists for the cheese', () => {
    mockFiles(['mature-blue-stilton.jpg']);

    const result = resolveCheeseCovers(['Mature Blue Stilton']);

    expect(result['Mature Blue Stilton']).toBe('/images/cheese/mature-blue-stilton.jpg');
  });

  it('returns null when no image file exists for the cheese', () => {
    const result = resolveCheeseCovers(['Unknown Cheese']);

    expect(result['Unknown Cheese']).toBeNull();
  });

  it('slugifies cheese names with special characters when looking up files', () => {
    mockFiles(['comte-aop.jpg']);

    const result = resolveCheeseCovers(['Comté AOP']);

    expect(result['Comté AOP']).toBe('/images/cheese/comte-aop.jpg');
  });
});
