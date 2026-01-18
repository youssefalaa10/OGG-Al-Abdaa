"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import { FaCheckCircle } from "react-icons/fa"; // success icon
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import "react-toastify/dist/ReactToastify.css";

const ContactUs = () => {
  const { executeRecaptcha } = useGoogleReCaptcha();

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    service: "",
    message: "",
  });

  // Form errors
  const [errors, setErrors] = useState({
    name: "",
    email: "",
    service: "",
    message: "",
  });

  // Loading and success states
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  // Reset `success` after a timeout, if you want the button to revert
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        setSuccess(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  // Handle input change
  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { id, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [id]: value,
    }));
  };

  // Basic validation
  const validate = () => {
    const newErrors = { name: "", email: "", service: "", message: "" };
    let isValid = true;

    if (!formData.name?.trim()) {
      newErrors.name = "Name is required.";
      isValid = false;
    }

    if (!formData.email?.trim()) {
      newErrors.email = "Email is required.";
      isValid = false;
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Please enter a valid email.";
      isValid = false;
    }

    if (!formData.message?.trim()) {
      newErrors.message = "Message is required.";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Clear success icon before each submit
    setSuccess(false);

    if (!validate()) return;

    // Check if reCAPTCHA is available
    if (!executeRecaptcha) {
      toast.error("reCAPTCHA is not loaded. Please refresh the page and try again.");
      return;
    }

    setLoading(true);

    try {
      // Execute reCAPTCHA
      const recaptchaToken = await executeRecaptcha("contact_form");

      const requestData = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        message: formData.message.trim(),
        ...(formData.service.trim() && { service: formData.service.trim() }),
        source: "oogtech",
        recaptchaToken,
      };

      console.log("ContactUs component sending:", { ...requestData, recaptchaToken: "[PRESENT]" });

      // Fixed axios.post - data goes in second parameter, config in third
      await axios.post("/api/contactus", requestData, {
        headers: {
          "Content-Type": "application/json",
        },
      });

      toast.success("Your message has been sent successfully!");
      setFormData({ name: "", email: "", service: "", message: "" });
      setSuccess(true);
    } catch (error) {
      console.error("ContactUs error:", error);
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const errorMessage = error.response?.data?.error || `Error sending message. Status: ${status}`;

        // Handle specific error cases
        if (status === 429) {
          toast.error("Too many requests. Please try again later.");
        } else if (status === 400 && errorMessage.includes("Security verification")) {
          toast.error("Security verification failed. Please try again.");
        } else {
          toast.error(errorMessage);
        }
      } else {
        toast.error("An unexpected error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      id="contact-us"
      className="flex flex-col md:flex-row justify-between items-start gap-8 mt-24 text-white"
    >
      {/* Left Section */}
      <div className="w-full md:w-1/2 flex flex-col justify-center">
        <h2 className="text-4xl font-bold mt-7 text-titleColor">
          Contact Us For
          <span className="block"> Collaboration</span>
        </h2>
        <p className="text-gray-400 mt-4">
          Reach out today to discuss your project
          <span className="block"> needs and start collaborating on</span>
          <span className="block"> something amazing!</span>
        </p>
      </div>

      {/* Right Section */}
      <div className="w-full md:w-1/2 p-6 rounded-lg shadow-lg">
        <form className="flex flex-col space-y-4" onSubmit={handleSubmit}>
          {/* Name and Email */}
          <div className="flex flex-col md:flex-row gap-4">
            {/* Name */}
            <div className="w-full md:w-1/2">
              <label
                htmlFor="name"
                className="text-sm font-semibold text-titleColor mb-4"
              >
                Name
              </label>
              <input
                type="text"
                id="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Your name"
                className="w-full px-4 py-2 rounded-lg bg-customDark text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-yellowColor"
              />
              {errors.name && (
                <p className="text-red-500 text-xs">{errors.name}</p>
              )}
            </div>

            {/* Email */}
            <div className="w-full md:w-1/2">
              <label
                htmlFor="email"
                className="text-sm font-semibold text-titleColor mb-4"
              >
                Email
              </label>
              <input
                type="email"
                id="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="example@gmail.com"
                className="w-full px-4 py-2 rounded-lg bg-customDark text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-yellowColor"
              />
              {errors.email && (
                <p className="text-red-500 text-xs">{errors.email}</p>
              )}
            </div>
          </div>

          {/* Service */}
          <div className="w-full">
            <label
              htmlFor="service"
              className="text-sm font-semibold text-titleColor mb-4"
            >
              Service (Optional)
            </label>
            <select
              id="service"
              value={formData.service}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-lg bg-customDark text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-yellowColor"
            >
              <option value="">Select a service</option>
              <option value="Web Development">Web Development</option>
              <option value="Mobile Apps">Mobile Apps</option>
              <option value="Enterprise Systems">Enterprise Systems</option>
              <option value="Digital Marketing">Digital Marketing</option>
              <option value="Cybersecurity">Cybersecurity</option>
              <option value="Technical Consulting">Technical Consulting</option>
              <option value="Other">Other</option>
            </select>
            {errors.service && (
              <p className="text-red-500 text-xs">{errors.service}</p>
            )}
          </div>

          {/* Message */}
          <div className="w-full">
            <label
              htmlFor="message"
              className="text-sm font-semibold text-titleColor mb-4"
            >
              Message
            </label>
            <textarea
              id="message"
              value={formData.message}
              onChange={handleChange}
              placeholder="Tell us about your project needs..."
              rows={4}
              className="w-full px-4 py-2 rounded-lg bg-customDark text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-yellowColor"
            ></textarea>
            {errors.message && (
              <p className="text-red-500 text-xs">{errors.message}</p>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading} // disable while loading
            className="w-full py-2 rounded-lg bg-yellowColor text-black font-semibold hover:bg-[#c9d85d] transition disabled:opacity-70"
          >
            {loading ? (
              // Loading state
              "Sending..."
            ) : success ? (
              // Success state (icon + text)
              <div className="flex items-center justify-center">
                <FaCheckCircle className="mr-2" />
                Sent
              </div>
            ) : (
              // Default label
              "Submit"
            )}
          </button>
        </form>
      </div>

      {/* ToastContainer to render the toast messages */}
      <ToastContainer />
    </section>
  );
};

export default ContactUs;
