import React, { useState, useRef } from "react";
import { View, StyleSheet, Alert } from "react-native";
import { Text, Button, TextInput, Card } from "react-native-paper";
import { CameraView, CameraType, useCameraPermissions } from "expo-camera";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BirdData } from "./index";

export default function Camera() {
  const [facing, setFacing] = useState<CameraType>("back");
  const [permission, requestPermission] = useCameraPermissions();
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [birdName, setBirdName] = useState("");
  const [location, setLocation] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>
          We need your permission to show the camera
        </Text>
        <Button onPress={requestPermission}>Grant Permission</Button>
      </View>
    );
  }

  function toggleCameraFacing() {
    setFacing((current) => (current === "back" ? "front" : "back"));
  }

  const takePicture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8,
        });
        if (photo) {
          setCapturedImage(photo.uri);
        }
      } catch (error) {
        console.error("Error taking picture:", error);
        Alert.alert("Error", "Failed to take picture");
      }
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission needed",
        "We need camera roll permissions to import images"
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });

    if (!result.canceled) {
      setCapturedImage(result.assets[0].uri);
    }
  };

  const saveBird = async () => {
    if (!capturedImage || !birdName.trim()) {
      Alert.alert(
        "Missing Information",
        "Please capture an image and enter a bird name"
      );
      return;
    }

    setIsSaving(true);
    try {
      const newBird: BirdData = {
        id: Date.now().toString(),
        imageUri: capturedImage,
        name: birdName.trim(),
        dateCaptured: new Date().toLocaleDateString(),
        location: location.trim() || undefined,
      };

      const existingBirds = await AsyncStorage.getItem("birds");
      const birds = existingBirds ? JSON.parse(existingBirds) : [];
      birds.push(newBird);
      await AsyncStorage.setItem("birds", JSON.stringify(birds));

      Alert.alert(
        "Success!",
        `${birdName} has been added to your collection!`,
        [{ text: "OK", onPress: () => router.back() }]
      );
    } catch (error) {
      console.error("Error saving bird:", error);
      Alert.alert("Error", "Failed to save bird to collection");
    } finally {
      setIsSaving(false);
    }
  };

  const retake = () => {
    setCapturedImage(null);
    setBirdName("");
    setLocation("");
  };

  if (capturedImage) {
    return (
      <View style={styles.container}>
        <Card style={styles.previewCard}>
          <Card.Cover
            source={{ uri: capturedImage }}
            style={styles.previewImage}
          />
          <Card.Content style={styles.formContainer}>
            <TextInput
              label="Bird Name *"
              value={birdName}
              onChangeText={setBirdName}
              mode="outlined"
              style={styles.input}
            />
            <TextInput
              label="Location (Optional)"
              value={location}
              onChangeText={setLocation}
              mode="outlined"
              style={styles.input}
            />
          </Card.Content>
        </Card>

        <View style={styles.buttonContainer}>
          <Button
            mode="outlined"
            onPress={retake}
            style={styles.button}
            disabled={isSaving}
          >
            Retake
          </Button>
          <Button
            mode="contained"
            onPress={saveBird}
            style={styles.button}
            loading={isSaving}
            disabled={isSaving}
          >
            Save to Collection
          </Button>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView style={styles.camera} facing={facing} ref={cameraRef}>
        <View style={styles.cameraButtonContainer}>
          <Button
            mode="contained"
            onPress={toggleCameraFacing}
            style={styles.cameraButton}
            icon="camera-flip"
          >
            Flip
          </Button>
        </View>
      </CameraView>

      <View style={styles.bottomControls}>
        <Button
          mode="outlined"
          onPress={pickImage}
          style={styles.controlButton}
          icon="image"
        >
          Import
        </Button>
        <Button
          mode="contained"
          onPress={takePicture}
          style={[styles.controlButton, styles.captureButton]}
          icon="camera"
        >
          Capture
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  message: {
    textAlign: "center",
    paddingBottom: 10,
  },
  camera: {
    flex: 1,
  },
  cameraButtonContainer: {
    position: "absolute",
    top: 20,
    right: 20,
  },
  cameraButton: {
    backgroundColor: "rgba(76, 175, 80, 0.8)",
  },
  bottomControls: {
    flexDirection: "row",
    justifyContent: "space-around",
    padding: 20,
    backgroundColor: "#fff",
  },
  controlButton: {
    flex: 1,
    marginHorizontal: 10,
  },
  captureButton: {
    backgroundColor: "#4CAF50",
  },
  previewCard: {
    margin: 15,
    flex: 1,
  },
  previewImage: {
    height: 300,
  },
  formContainer: {
    padding: 15,
  },
  input: {
    marginBottom: 15,
  },
  buttonContainer: {
    flexDirection: "row",
    padding: 15,
    gap: 15,
  },
  button: {
    flex: 1,
  },
});
