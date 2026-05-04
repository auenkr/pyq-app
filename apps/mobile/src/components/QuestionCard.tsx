import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAppTheme } from "../theme/colors";

type Question = {
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
};

type Props = {
  question: Question;
  optionOrder?: Array<"A" | "B" | "C" | "D">;
  selected?: "A" | "B" | "C" | "D";
  correctOption?: "A" | "B" | "C" | "D";
  onSelect: (option: "A" | "B" | "C" | "D") => void;
};

export function QuestionCard({ question, optionOrder = ["A", "B", "C", "D"], selected, correctOption, onSelect }: Props) {
  const { colors } = useAppTheme();
  const optionLabels = {
    A: question.optionA,
    B: question.optionB,
    C: question.optionC,
    D: question.optionD
  } as const;
  const options = optionOrder.map((key) => [key, optionLabels[key]]) as ReadonlyArray<readonly ["A" | "B" | "C" | "D", string]>;
  const correctAnswerText = correctOption ? optionLabels[correctOption] : undefined;

  return (
    <View style={styles.card}>
      <Text style={[styles.question, { color: colors.text }]}>{question.questionText}</Text>
      {options.map(([key, label]) => {
        const isSelected = selected === key;
        const isCorrect = correctOption === key;
        const isWrong = selected === key && correctOption && selected !== correctOption;
        return (
          <Pressable
            key={key}
            accessibilityRole="button"
            onPress={() => onSelect(key)}
            style={[
              styles.option,
              { backgroundColor: colors.surface, borderColor: colors.border },
              isSelected && { borderColor: colors.primary },
              isCorrect && { backgroundColor: colors.successBg, borderColor: colors.success },
              isWrong && { borderColor: colors.danger }
            ]}
          >
            <Text style={[styles.optionText, { color: colors.text }]}>{label}</Text>
          </Pressable>
        );
      })}
      {selected && correctOption && selected !== correctOption ? (
        <Text style={[styles.feedback, { color: colors.danger }]}>Correct answer: {correctAnswerText}</Text>
      ) : null}
      {selected && correctOption && selected === correctOption ? (
        <Text style={[styles.feedback, { color: colors.success }]}>Correct</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 12
  },
  question: {
    fontSize: 20,
    fontWeight: "700",
    lineHeight: 28
  },
  option: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 14
  },
  optionText: {
    fontSize: 16,
    lineHeight: 22
  },
  feedback: {
    fontWeight: "600"
  }
});
