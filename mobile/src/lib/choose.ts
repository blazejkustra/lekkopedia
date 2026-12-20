import { ActionSheetIOS, Alert, Platform } from "react-native";

export type Choice = { label: string; destructive?: boolean; onPress: () => void };

const CANCEL = "Anuluj";
const ANDROID_MAX_BUTTONS = 3;

function chooseIos(title: string, choices: Choice[]) {
  const destructive = choices.flatMap((choice, index) => (choice.destructive ? [index] : []));
  ActionSheetIOS.showActionSheetWithOptions(
    { title, options: [...choices.map((choice) => choice.label), CANCEL], cancelButtonIndex: choices.length, destructiveButtonIndex: destructive },
    (index) => choices[index]?.onPress(),
  );
}

function chooseAndroid(title: string, choices: Choice[]) {
  const buttons = choices.map((choice) => ({ text: choice.label, onPress: choice.onPress, style: choice.destructive ? ("destructive" as const) : ("default" as const) }));
  const withCancel = buttons.length < ANDROID_MAX_BUTTONS ? [{ text: CANCEL, style: "cancel" as const }, ...buttons] : buttons;
  Alert.alert(title, undefined, withCancel, { cancelable: true });
}

export function choose(title: string, choices: Choice[]) {
  if (Platform.OS === "ios") {
    chooseIos(title, choices);
  } else {
    chooseAndroid(title, choices);
  }
}

export function confirm(title: string, message: string, action: string, onConfirm: () => void) {
  Alert.alert(title, message, [
    { text: CANCEL, style: "cancel" },
    { text: action, style: "destructive", onPress: onConfirm },
  ]);
}
