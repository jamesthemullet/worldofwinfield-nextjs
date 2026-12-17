import { listStaticImages } from './static-images';
import { resolveWishListCovers } from './wish-list-covers';

jest.mock('./static-images');

const mockedListStaticImages = jest.mocked(listStaticImages);
const mockFiles = (files: string[]) => mockedListStaticImages.mockReturnValue(files);

beforeEach(() => {
  mockFiles([]);
});

afterEach(() => {
  jest.resetAllMocks();
});

describe('resolveWishListCovers', () => {
  it('returns the image path when a jpg file exists for the place', () => {
    mockFiles(['san-sebastian.jpg']);

    const result = resolveWishListCovers(['San Sebastian']);

    expect(result['San Sebastian']).toBe('/images/wish-list/san-sebastian.jpg');
  });

  it('returns null when no image file exists for the place', () => {
    const result = resolveWishListCovers(['Unknown Place']);

    expect(result['Unknown Place']).toBeNull();
  });

  it('resolves multiple places and keys the result by name', () => {
    mockFiles(['tokyo.jpg']);

    const result = resolveWishListCovers(['Tokyo', 'Unknown Place']);

    expect(result['Tokyo']).toBe('/images/wish-list/tokyo.jpg');
    expect(result['Unknown Place']).toBeNull();
  });
});
