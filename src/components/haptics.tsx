import type { ButtonHTMLAttributes } from "react";

/**
 * Mark a checkbox as a switch (`<input type="checkbox" switch>`), which iOS
 * (Safari 18 and later) answers with a tap of haptic feedback when it is
 * turned. React has no prop for the attribute, so it is set on the element.
 */
export const markSwitch = (el: HTMLInputElement | null) => {
	el?.setAttribute("switch", "");
};

interface HapticButtonProps
	extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "type"> {
	onPress: () => void;
}

/**
 * A button that gives a tap of haptic feedback on iPhones. Turning a switch
 * is the only thing on a web page that makes iOS vibrate, so on touch screens
 * an unseen switch lies over the button and takes the taps, passing each one
 * on as a press. Keyboards, mice and assistive technology use the button
 * underneath, which looks and works as before.
 */
export function HapticButton({ onPress, ...button }: HapticButtonProps) {
	return (
		<span className="haptic">
			<button type="button" {...button} onClick={onPress} />
			<input
				type="checkbox"
				className="haptic-tap"
				ref={markSwitch}
				tabIndex={-1}
				aria-hidden="true"
				disabled={button.disabled}
				onClick={onPress}
			/>
		</span>
	);
}
