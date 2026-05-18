import { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { Check, ChevronDown, ChevronRight, Globe2, Search, Smartphone } from "lucide-react-native";

import { ViridoTheme } from "../../constants/theme";

const { green, ink, inkSoft, white } = ViridoTheme;

export type CountryDialOption = {
  iso: string;
  flag: string;
  name: string;
  dialCode: string;
};

export const COUNTRY_DIAL_OPTIONS: CountryDialOption[] = [
  { iso: "IN", flag: "🇮🇳", name: "India", dialCode: "+91" },
  { iso: "US", flag: "🇺🇸", name: "United States", dialCode: "+1" },
  { iso: "GB", flag: "🇬🇧", name: "United Kingdom", dialCode: "+44" },
  { iso: "CA", flag: "🇨🇦", name: "Canada", dialCode: "+1" },
  { iso: "AU", flag: "🇦🇺", name: "Australia", dialCode: "+61" },
  { iso: "AE", flag: "🇦🇪", name: "UAE", dialCode: "+971" },
  { iso: "SG", flag: "🇸🇬", name: "Singapore", dialCode: "+65" },
  { iso: "MY", flag: "🇲🇾", name: "Malaysia", dialCode: "+60" },
  { iso: "DE", flag: "🇩🇪", name: "Germany", dialCode: "+49" },
  { iso: "FR", flag: "🇫🇷", name: "France", dialCode: "+33" },
  { iso: "AT", flag: "🇦🇹", name: "Austria", dialCode: "+43" },
  { iso: "BE", flag: "🇧🇪", name: "Belgium", dialCode: "+32" },
  { iso: "BR", flag: "🇧🇷", name: "Brazil", dialCode: "+55" },
  { iso: "CH", flag: "🇨🇭", name: "Switzerland", dialCode: "+41" },
  { iso: "CN", flag: "🇨🇳", name: "China", dialCode: "+86" },
  { iso: "ES", flag: "🇪🇸", name: "Spain", dialCode: "+34" },
  { iso: "IT", flag: "🇮🇹", name: "Italy", dialCode: "+39" },
  { iso: "IE", flag: "🇮🇪", name: "Ireland", dialCode: "+353" },
  { iso: "ID", flag: "🇮🇩", name: "Indonesia", dialCode: "+62" },
  { iso: "IL", flag: "🇮🇱", name: "Israel", dialCode: "+972" },
  { iso: "JP", flag: "🇯🇵", name: "Japan", dialCode: "+81" },
  { iso: "KR", flag: "🇰🇷", name: "South Korea", dialCode: "+82" },
  { iso: "MX", flag: "🇲🇽", name: "Mexico", dialCode: "+52" },
  { iso: "NL", flag: "🇳🇱", name: "Netherlands", dialCode: "+31" },
  { iso: "NG", flag: "🇳🇬", name: "Nigeria", dialCode: "+234" },
  { iso: "NZ", flag: "🇳🇿", name: "New Zealand", dialCode: "+64" },
  { iso: "PH", flag: "🇵🇭", name: "Philippines", dialCode: "+63" },
  { iso: "SA", flag: "🇸🇦", name: "Saudi Arabia", dialCode: "+966" },
  { iso: "SE", flag: "🇸🇪", name: "Sweden", dialCode: "+46" },
  { iso: "TH", flag: "🇹🇭", name: "Thailand", dialCode: "+66" },
  { iso: "TR", flag: "🇹🇷", name: "Turkey", dialCode: "+90" },
  { iso: "ZA", flag: "🇿🇦", name: "South Africa", dialCode: "+27" },
];

const FEATURED_COUNTRY_ISOS = new Set(["IN", "US", "GB", "CA", "AU", "AE", "SG", "MY", "DE", "FR"]);

type CountryPhoneInputProps = TextInputProps & {
  label: string;
  country: CountryDialOption;
  onCountryChange: (country: CountryDialOption) => void;
  error?: string;
};

export function formatPhoneForCountry(country: CountryDialOption, rawValue: string): string {
  let digits = rawValue.replace(/\D/g, "");
  const countryDigits = country.dialCode.replace(/\D/g, "");
  if (digits.startsWith(countryDigits)) digits = digits.slice(countryDigits.length);
  if (digits.startsWith("0") && country.iso !== "IT") digits = digits.replace(/^0+/, "");
  return `${country.dialCode}${digits}`;
}

export default function CountryPhoneInput({
  label,
  country,
  onCountryChange,
  error,
  value,
  onFocus,
  onBlur,
  style,
  ...rest
}: CountryPhoneInputProps) {
  const [focused, setFocused] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [showAllCountries, setShowAllCountries] = useState(false);
  const [query, setQuery] = useState("");

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base =
      showAllCountries || q
        ? COUNTRY_DIAL_OPTIONS
        : COUNTRY_DIAL_OPTIONS.filter((item) => FEATURED_COUNTRY_ISOS.has(item.iso));
    const filtered = q
      ? base.filter((item) =>
      `${item.name} ${item.iso} ${item.dialCode}`.toLowerCase().includes(q),
    )
      : base;
    return [
      ...filtered.filter((item) => item.iso === country.iso),
      ...filtered.filter((item) => item.iso !== country.iso),
    ];
  }, [country.iso, query, showAllCountries]);

  const borderColor = error ? "#E53E3E" : focused ? green : "rgba(22, 24, 26, 0.14)";

  function choose(item: CountryDialOption) {
    onCountryChange(item);
    setPickerOpen(false);
    setShowAllCountries(false);
    setQuery("");
  }

  function openPicker() {
    setShowAllCountries(false);
    setQuery("");
    setPickerOpen(true);
  }

  function closePicker() {
    setPickerOpen(false);
    setShowAllCountries(false);
    setQuery("");
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputShell, { borderColor }]}>
        <Smartphone size={20} color={green} strokeWidth={2.2} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Choose country code"
          onPress={openPicker}
          style={styles.countryButton}
        >
          <Text style={styles.flag}>{country.flag}</Text>
          <View style={styles.countryTextWrap}>
            <Text style={styles.countryName} numberOfLines={1}>
              {country.iso} {country.dialCode}
            </Text>
          </View>
          <ChevronDown size={16} color={inkSoft} strokeWidth={2.2} />
        </Pressable>
        <TextInput
          {...rest}
          value={value}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          placeholderTextColor={inkSoft}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          autoComplete="tel"
          style={[styles.input, style]}
        />
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}

      <Modal
        visible={pickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerOpen(false)}
      >
        <View style={styles.modalRoot}>
          <Pressable
            style={styles.backdrop}
            onPress={closePicker}
            accessibilityRole="button"
            accessibilityLabel="Close country picker"
          />
          <View style={styles.dropdownPanel}>
            <View style={styles.searchShell}>
              <Search size={20} color={inkSoft} strokeWidth={2.2} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search country"
                placeholderTextColor={inkSoft}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.searchInput}
              />
            </View>
            <ScrollView style={styles.optionList} keyboardShouldPersistTaps="handled">
              {options.map((item) => (
                <Pressable
                  key={`${item.iso}-${item.dialCode}`}
                  onPress={() => choose(item)}
                  style={({ pressed }) => [
                    styles.optionRow,
                    item.iso === country.iso && styles.optionRowActive,
                    pressed && styles.optionRowPressed,
                  ]}
                >
                  <Text style={styles.optionFlag}>{item.flag}</Text>
                  <Text style={styles.optionName} numberOfLines={1} ellipsizeMode="tail">
                    {item.name}
                  </Text>
                  {item.iso === country.iso ? (
                    <Check size={20} color={green} strokeWidth={3} />
                  ) : null}
                  <Text style={styles.optionCode}>{item.dialCode}</Text>
                </Pressable>
              ))}
            </ScrollView>
            {!showAllCountries ? (
              <Pressable
                style={styles.allCountriesRow}
                onPress={() => {
                  setQuery("");
                  setShowAllCountries(true);
                }}
              >
                <View style={styles.allCountriesLeft}>
                  <Globe2 size={24} color={green} strokeWidth={2.2} />
                  <Text style={styles.allCountriesText}>All countries</Text>
                </View>
                <ChevronRight size={23} color={ink} strokeWidth={2.3} />
              </Pressable>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: ink,
    marginBottom: 8,
    letterSpacing: -0.15,
  },
  inputShell: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 14,
    backgroundColor: white,
    paddingLeft: 14,
    paddingRight: 14,
    minHeight: 58,
  },
  countryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    minWidth: 126,
    maxWidth: 138,
    paddingLeft: 10,
    paddingRight: 8,
    paddingVertical: 8,
    marginLeft: 8,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: "rgba(22, 24, 26, 0.14)",
  },
  flag: {
    fontSize: 20,
  },
  countryTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  countryName: {
    color: ink,
    fontSize: 13,
    fontWeight: "800",
  },
  input: {
    flex: 1,
    color: ink,
    fontSize: 15,
    fontWeight: "500",
    minHeight: 52,
    paddingVertical: 14,
    paddingLeft: 10,
  },
  error: {
    color: "#E53E3E",
    fontSize: 12,
    marginTop: 6,
    marginLeft: 2,
  },
  modalRoot: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    ...Platform.select({
      web: { justifyContent: "center" },
      default: {},
    }),
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255, 255, 255, 0.54)",
    ...Platform.select({
      web: {
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
      },
      default: {
        backgroundColor: "rgba(255, 255, 255, 0.68)",
      },
    }),
  },
  dropdownPanel: {
    backgroundColor: white,
    borderWidth: 1.5,
    borderColor: "rgba(22, 24, 26, 0.18)",
    borderRadius: 18,
    paddingTop: 12,
    maxHeight: "62%",
    width: "100%",
    alignSelf: "center",
    maxWidth: 430,
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOpacity: 0.12,
        shadowRadius: 28,
        shadowOffset: { width: 0, height: 14 },
      },
      android: { elevation: 14 },
      web: {
        boxShadow: "0px 18px 42px rgba(0, 0, 0, 0.14)",
      },
      default: {},
    }),
  },
  searchShell: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(22, 24, 26, 0.14)",
    borderRadius: 14,
    minHeight: 48,
    marginHorizontal: 12,
    marginBottom: 10,
    paddingHorizontal: 12,
    backgroundColor: white,
  },
  searchInput: {
    flex: 1,
    color: ink,
    fontSize: 15,
    fontWeight: "500",
    paddingVertical: 10,
    paddingLeft: 10,
  },
  optionList: {
    maxHeight: 330,
    paddingHorizontal: 12,
  },
  optionRow: {
    flexDirection: "row",
    flexWrap: "nowrap",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  optionRowActive: {
    backgroundColor: "rgba(34, 166, 54, 0.08)",
  },
  optionRowPressed: {
    opacity: 0.82,
  },
  optionFlag: {
    fontSize: 22,
    width: 28,
    textAlign: "center",
  },
  optionName: {
    flex: 1,
    color: ink,
    fontSize: 16,
    fontWeight: "700",
    minWidth: 0,
  },
  optionCode: {
    color: inkSoft,
    fontSize: 15,
    fontWeight: "700",
    minWidth: 48,
    textAlign: "right",
  },
  allCountriesRow: {
    minHeight: 54,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(22, 24, 26, 0.12)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  allCountriesLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  allCountriesText: {
    color: green,
    fontSize: 16,
    fontWeight: "800",
  },
});
