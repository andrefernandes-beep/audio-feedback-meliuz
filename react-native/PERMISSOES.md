# Permissões de microfone — Bare React Native

## Instalação

```bash
npm install react-native-audio-recorder-player
cd ios && pod install
```

## iOS — Info.plist

Adicionar dentro de `<dict>` em `ios/[NomeProjeto]/Info.plist`:

```xml
<key>NSMicrophoneUsageDescription</key>
<string>O Méliuz usa o microfone para gravar seu feedback de voz e melhorar o app.</string>
```

A permissão é solicitada pelo sistema automaticamente quando `startRecorder()` é chamado
pela primeira vez. Se o usuário negar, o hook captura o erro e define estado `'negado'`.

## Android — AndroidManifest.xml

Adicionar dentro de `<manifest>` em `android/app/src/main/AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.RECORD_AUDIO" />
```

A solicitação em runtime (`PermissionsAndroid.request`) já está implementada no
`useAudioRecorder.ts` — não é necessário adicionar nada no código.

## Versões mínimas para pausar/retomar gravação

- iOS: 13+
- Android: API 24 (Android 7.0+)

Em dispositivos abaixo dessas versões, `pauseRecorder()` pode falhar silenciosamente.
O hook trata o erro com `console.error` e mantém o estado anterior.
