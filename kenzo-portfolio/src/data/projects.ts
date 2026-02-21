export interface Project {
  title: string;
  description: string;
  tech: string[];
  githubUrl?: string;
  featured: boolean;
}

export const projects: Project[] = [
  {
    title: 'AI Nutrition Analyzer',
    description:
      'iOS app that uses the ChatGPT API to analyze meals from photos or text descriptions and return detailed nutritional breakdowns. Built with UIKit and Swift, featuring a clean camera-first interface for logging food intake, tracking macros, and getting AI-powered dietary insights.',
    tech: ['Swift', 'UIKit', 'ChatGPT API', 'iOS'],
    featured: true,
  },
  {
    title: 'AI-Generated Image Detector',
    description:
      'Binary image classifier that distinguishes AI-generated images from real photographs with 87.8% accuracy. Trained a convolutional neural network in PyTorch with CUDA acceleration on a labeled dataset of real vs. synthetic images. Applied OpenCV preprocessing and scikit-learn evaluation pipelines.',
    tech: ['Python', 'PyTorch', 'CUDA', 'OpenCV', 'scikit-learn'],
    featured: true,
  },
  {
    title: 'Book Recommendation System',
    description:
      'Collaborative filtering recommendation engine built with Python. Implements user-based and item-based similarity using cosine distance (SciPy) and matrix factorization (NumPy/pandas). Evaluated with precision@k and recall@k metrics across a dataset of 270,000+ ratings.',
    tech: ['Python', 'NumPy', 'pandas', 'scikit-learn', 'SciPy'],
    featured: true,
  },
  {
    title: 'File Compressor / Decompressor',
    description:
      'Lossless compression tool using Huffman encoding. Builds optimal prefix-free trees from character frequency analysis, encodes files to binary bitstream, and decompresses back to original with full integrity. Achieved 70% reduction in file size and profiled runtime with gprof to cut overhead by 10%.',
    tech: ['C++', 'Huffman Encoding', 'Bitwise I/O', 'gprof'],
    featured: false,
  },
  {
    title: 'Encrypter / Decrypter',
    description:
      'Low-level encryption and decryption program written in ARM Assembly, deployed and tested on a Raspberry Pi. Processes user-inputted messages and a book cipher for encode/decode. Demonstrates bitwise operations, memory addressing, register manipulation, and subroutine calling conventions.',
    tech: ['ARM Assembly', 'Raspberry Pi', 'Bit-shifting', 'Registers'],
    featured: false,
  },
  {
    title: 'Ticket System Simulation',
    description:
      'Ticket system in Java simulating UCSD tutor office hours. Implements a min-heap for the priority queue ADT to rank four ticket categories by urgency. Tested edge cases and queue behavior with JUnit, replicating real-world triage logic.',
    tech: ['Java', 'JUnit', 'Min-Heap', 'Priority Queue'],
    featured: false,
  },
];
