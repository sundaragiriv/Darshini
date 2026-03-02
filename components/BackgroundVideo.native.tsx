import React from "react";
import { StyleSheet } from "react-native";
import { Video, ResizeMode } from "expo-av";

interface Props {
  isMuted: boolean;
}

export default function BackgroundVideo({ isMuted }: Props) {
  return (
    <Video
      source={require("../assets/bg_motion.mp4")}
      rate={1.0}
      volume={isMuted ? 0 : 1}
      isMuted={isMuted}
      resizeMode={ResizeMode.COVER}
      shouldPlay
      isLooping
      style={StyleSheet.absoluteFill}
    />
  );
}
