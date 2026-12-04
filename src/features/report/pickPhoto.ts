/**
 * Foto do treino: tirar com a câmera ou escolher da galeria.
 * O arquivo é copiado para o diretório de documentos do app (o cache do picker pode ser limpo pelo SO).
 */
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

export type PhotoSource = 'camera' | 'library';

const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8, allowsEditing: true, aspect: [3, 4] };

async function persist(uri: string, name: string): Promise<string> {
  try {
    const dir = new Directory(Paths.document, 'photos');
    dir.create({ idempotent: true });
    const ext = uri.split('?')[0].split('.').pop()?.toLowerCase() || 'jpg';
    const dest = new File(dir, `${name}-${Date.now()}.${ext}`);
    await new File(uri).copy(dest);
    return dest.uri;
  } catch {
    return uri; // sem cópia, usa o arquivo do picker mesmo
  }
}

export async function pickPhotoFrom(source: PhotoSource, name: string): Promise<string | undefined> {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Câmera bloqueada', 'Permita o acesso à câmera nas configurações para tirar a foto.');
      return undefined;
    }
  }
  const res = source === 'camera' ? await ImagePicker.launchCameraAsync(OPTIONS) : await ImagePicker.launchImageLibraryAsync(OPTIONS);
  if (res.canceled || !res.assets?.[0]) return undefined;
  return persist(res.assets[0].uri, name);
}

/** Pergunta a origem (câmera/galeria) e devolve o URI persistido, ou undefined se cancelado. */
export function choosePhoto(name: string): Promise<string | undefined> {
  return new Promise((resolve) => {
    Alert.alert(
      'Foto do treino',
      'De onde vem a foto?',
      [
        { text: 'Tirar foto', onPress: () => pickPhotoFrom('camera', name).then(resolve, () => resolve(undefined)) },
        { text: 'Galeria', onPress: () => pickPhotoFrom('library', name).then(resolve, () => resolve(undefined)) },
        { text: 'Cancelar', style: 'cancel', onPress: () => resolve(undefined) },
      ],
      { cancelable: true, onDismiss: () => resolve(undefined) },
    );
  });
}
