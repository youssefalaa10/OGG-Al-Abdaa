"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import { FaCheckCircle } from "react-icons/fa"; // success icon
import "react-toastify/dist/ReactToastify.css";

const ContactUs = () => {
  // Form state
  const [formData, setFormData] = useState({
    clientName: "",
    clientEmail: "",
    message: "",
  });

  // Form errors
  const [errors, setErrors] = useState({
    clientName: "",
    clientEmail: "",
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
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { id, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [id]: value,
    }));
  };

  // Basic validation
  const validate = () => {
    const newErrors = { clientName: "", clientEmail: "", message: "" };
    let isValid = true;

    if (!formData.clientName) {
      newErrors.clientName = "Name is required.";
      isValid = false;
    }

    if (!formData.clientEmail) {
      newErrors.clientEmail = "Email is required.";
      isValid = false;
    } else if (!/\S+@\S+\.\S+/.test(formData.clientEmail)) {
      newErrors.clientEmail = "Please enter a valid email.";
      isValid = false;
    }

    if (!formData.message) {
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

    setLoading(true);

    try {
      // Adjust the URL if needed (relative vs. absolute).
      await axios.post("/api/contactus", formData);

      toast.success("Your message has been sent successfully!");
      setFormData({ clientName: "", clientEmail: "", message: "" });
      setSuccess(true);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const errorMessage =
          error.response?.data?.error ||
          "Error sending message. Please try again.";
        toast.error(errorMessage);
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
                htmlFor="clientName"
                className="text-sm font-semibold text-titleColor mb-4"
              >
                Name
              </label>
              <input
                type="text"
                id="clientName"
                value={formData.clientName}
                onChange={handleChange}
                placeholder="Your name"
                className="w-full px-4 py-2 rounded-lg bg-customDark text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-yellowColor"
              />
              {errors.clientName && (
                <p className="text-red-500 text-xs">{errors.clientName}</p>
              )}
            </div>

            {/* Email */}
            <div className="w-full md:w-1/2">
              <label
                htmlFor="clientEmail"
                className="text-sm font-semibold text-titleColor mb-4"
              >
                Email
              </label>
              <input
                type="email"
                id="clientEmail"
                value={formData.clientEmail}
                onChange={handleChange}
                placeholder="example@gmail.com"
                className="w-full px-4 py-2 rounded-lg bg-customDark text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-yellowColor"
              />
              {errors.clientEmail && (
                <p className="text-red-500 text-xs">{errors.clientEmail}</p>
              )}
            </div>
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
